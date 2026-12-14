import type { ExtensionUIContext } from "@earendil-works/pi-coding-agent";
import {
  answerStateToResult,
  createEmptyAnswer,
  formatResult,
} from "./results.ts";
import { CUSTOM_OPTION_LABEL } from "./schema.ts";
import type { AnswerState, DialogResult, Question } from "./types.ts";

type RpcQuestionnaireUI = Pick<ExtensionUIContext, "select" | "input">;

const SKIP = "Skip this question";
const DONE = "Done selecting";
const KEEP = "Keep current answer";
const REMOVE_CUSTOM = "Remove written answer";
const SUBMIT = "Submit answers";
const DECLINE = "Decline questionnaire";

type QuestionOutcome = "done" | "declined" | "cancelled";

async function askQuestion(
  ui: RpcQuestionnaireUI,
  question: Question,
  index: number,
  total: number,
  answer: AnswerState,
  signal?: AbortSignal,
): Promise<QuestionOutcome> {
  const multiple = question.type === "multiple";
  const heading = `[${question.label ?? question.id}] ${index + 1}/${total}\n\n${question.question}`;
  // RPC select options are strings, so keep Markdown descriptions in the title.
  const descriptions = question.options.flatMap((option, optionIndex) =>
    option.description
      ? [`### ${optionIndex + 1}. ${option.label}\n\n${option.description}`]
      : [],
  );

  while (!signal?.aborted) {
    const optionLines = question.options.map((option, optionIndex) =>
      `${multiple ? (answer.selected.has(optionIndex) ? "[x] " : "[ ] ") : ""}${optionIndex + 1}. ${option.label}`,
    );
    const hasAnswer = answer.selected.size > 0 || Boolean(answer.custom);
    const title = [
      heading,
      multiple ? "Toggle options, then choose Done selecting." : "Choose an option or write your own answer.",
      ...descriptions,
      ...(hasAnswer ? [`Current answer:\n${formatResult("submitted", [answerStateToResult(question, answer)])}`] : []),
    ].join("\n\n");
    const choice = await ui.select(title, [
      ...optionLines,
      CUSTOM_OPTION_LABEL,
      ...(answer.custom ? [REMOVE_CUSTOM] : []),
      ...(multiple ? [DONE] : hasAnswer ? [KEEP] : []),
      SKIP,
    ], { signal });
    if (signal?.aborted) return "cancelled";
    if (choice === undefined) return "declined";
    if (choice === SKIP) {
      answer.selected.clear();
      delete answer.custom;
      return "done";
    }
    if (multiple ? choice === DONE : hasAnswer && choice === KEEP) return "done";
    if (answer.custom && choice === REMOVE_CUSTOM) {
      delete answer.custom;
      continue;
    }

    const optionIndex = optionLines.indexOf(choice);
    if (optionIndex !== -1) {
      if (!multiple) {
        answer.selected.clear();
        delete answer.custom;
      }
      if (answer.selected.has(optionIndex)) answer.selected.delete(optionIndex);
      else answer.selected.add(optionIndex);
      if (!multiple) return "done";
      continue;
    }

    // T3 can return written text directly from its native question UI.
    // An empty input placeholder keeps the full title as T3's question body.
    const written = choice === CUSTOM_OPTION_LABEL
      ? await ui.input(`${heading}\n\n${CUSTOM_OPTION_LABEL}`, "", { signal })
      : choice;
    if (signal?.aborted) return "cancelled";
    const custom = written?.trim();
    // Dismissing the text input returns to this question, like the terminal UI.
    if (!custom) continue;
    if (!multiple) answer.selected.clear();
    answer.custom = custom;
    if (!multiple) return "done";
  }
  return "cancelled";
}

/** Use only RPC-supported prompts so hosts such as T3 can render native questions. */
export async function showRpcQuestionnaire(
  ui: RpcQuestionnaireUI,
  questions: Question[],
  signal?: AbortSignal,
): Promise<DialogResult> {
  const answers = questions.map(() => createEmptyAnswer());
  const ask = (index: number) => askQuestion(
    ui, questions[index]!, index, questions.length, answers[index]!, signal,
  );

  for (let index = 0; index < questions.length; index++) {
    const outcome = await ask(index);
    if (outcome !== "done") return { kind: outcome };
  }

  const changes = questions.map((question, index) =>
    `Change ${index + 1}. ${question.label ?? question.id}`,
  );
  while (!signal?.aborted) {
    const summary = formatResult("submitted", questions.map((question, index) =>
      answerStateToResult(question, answers[index]!),
    ));
    // A confirm() would appear as a permission approval in T3, not a question.
    const choice = await ui.select(
      `Review answers\n\n${summary}\n\nSelect Submit answers to confirm, or choose a question to change. Skipped questions stay unanswered.`,
      [SUBMIT, ...changes, DECLINE],
      { signal },
    );
    if (signal?.aborted) return { kind: "cancelled" };
    if (choice === undefined || choice === DECLINE) return { kind: "declined" };
    if (choice === SUBMIT) return { kind: "submitted", answers };
    const index = changes.indexOf(choice);
    if (index !== -1) {
      const outcome = await ask(index);
      if (outcome !== "done") return { kind: outcome };
    }
  }
  return { kind: "cancelled" };
}
