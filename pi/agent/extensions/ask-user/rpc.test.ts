import { describe, expect, mock, test } from "bun:test";
import type {
  ExtensionAPI,
  ExtensionToolContext,
  ExtensionUIDialogOptions,
  ToolDefinition,
} from "@earendil-works/pi-coding-agent";
import askUser from "./index.ts";
import { answerStateToResult } from "./results.ts";
import { showRpcQuestionnaire } from "./rpc.ts";
import { AskUserParams, CUSTOM_OPTION_LABEL } from "./schema.ts";
import type { AskUserDetails, DialogResult, Question } from "./types.ts";

const question = (overrides: Partial<Question> = {}): Question => ({
  id: "editor",
  label: "Editor",
  question: "Which editor should be used?",
  type: "single",
  options: [{ label: "Vim" }, { label: "Emacs" }],
  ...overrides,
});

const twoQuestions = () => [
  question(),
  question({
    id: "shell",
    label: "Shell",
    question: "Which shell should be used?",
    options: [{ label: "Zsh" }, { label: "Fish" }],
  }),
];

type Selection = string | undefined | ((
  title: string,
  options: string[],
  opts?: ExtensionUIDialogOptions,
) => string | undefined);

function scriptedUI(selections: Selection[], inputs: Array<string | undefined> = []) {
  return {
    select: mock(async (title: string, options: string[], opts?: ExtensionUIDialogOptions) => {
      if (selections.length === 0) throw new Error(`Unexpected select: ${title}`);
      const next = selections.shift();
      return typeof next === "function" ? next(title, options, opts) : next;
    }),
    input: mock(async (_title: string, _placeholder?: string, _opts?: ExtensionUIDialogOptions) => {
      if (inputs.length === 0) throw new Error("Unexpected input");
      return inputs.shift();
    }),
    custom: mock(async (): Promise<DialogResult> => {
      throw new Error("RPC must not open a terminal component");
    }),
    confirm: mock(async () => {
      throw new Error("Answer review must not appear as a permission approval");
    }),
  };
}

function submittedResults(result: DialogResult, questions: Question[]) {
  expect(result.kind).toBe("submitted");
  if (result.kind !== "submitted") throw new Error("Expected submitted answers");
  return questions.map((question, index) => answerStateToResult(question, result.answers[index]!));
}

function registeredTool() {
  let tool: ToolDefinition<typeof AskUserParams, AskUserDetails> | undefined;
  askUser({
    on: () => () => {},
    registerTool: (definition: typeof tool) => { tool = definition; },
  } as unknown as ExtensionAPI);
  if (!tool) throw new Error("ask_user was not registered");
  return tool;
}

function executeTool(
  ui: ReturnType<typeof scriptedUI>,
  questions = [question()],
  mode: ExtensionToolContext["mode"] = "rpc",
  signal?: AbortSignal,
  hasUI = mode === "rpc" || mode === "tui",
) {
  const ctx = { mode, hasUI, ui } as unknown as ExtensionToolContext;
  return registeredTool().execute("questionnaire-test", { questions }, signal, undefined, ctx);
}

describe("RPC questionnaire", () => {
  test("asks sequential native questions and reviews explicit skipped answers", async () => {
    const questions = twoQuestions();
    const ui = scriptedUI(["2. Emacs", "Skip this question", "Submit answers"]);
    const results = submittedResults(await showRpcQuestionnaire(ui, questions), questions);

    expect(results[0]?.answers).toEqual([{ kind: "option", label: "Emacs", optionIndex: 2 }]);
    expect(results[1]?.answered).toBe(false);
    expect(ui.select.mock.calls[0]?.[0]).toContain("[Editor] 1/2");
    expect(ui.select.mock.calls[1]?.[0]).toContain("[Shell] 2/2");
    expect(ui.select.mock.calls[2]?.[0]).toContain("Emacs");
    expect(ui.select.mock.calls[2]?.[0]).toContain("(not answered)");
    expect(ui.custom).not.toHaveBeenCalled();
    expect(ui.confirm).not.toHaveBeenCalled();
  });

  test("preserves duplicate option indices and full Markdown descriptions", async () => {
    const description = "First paragraph\n\n```mermaid\nflowchart LR\nA --> B\n```";
    const questions = [question({ options: [
      { label: "Same", description },
      { label: "Same", description: "Second option" },
    ] })];
    const ui = scriptedUI(["2. Same", "Submit answers"]);
    const results = submittedResults(await showRpcQuestionnaire(ui, questions), questions);

    expect(results[0]?.answers[0]?.optionIndex).toBe(2);
    expect(ui.select.mock.calls[0]?.[0]).toContain(description);
    expect(ui.select.mock.calls[0]?.[0]).toContain("### 2. Same\n\nSecond option");
    expect(ui.select.mock.calls[0]?.[1]).toEqual([
      "1. Same", "2. Same", CUSTOM_OPTION_LABEL, "Skip this question",
    ]);
  });

  test("option labels cannot collide with questionnaire controls", async () => {
    const questions = [question({ options: [
      { label: "Skip this question" }, { label: CUSTOM_OPTION_LABEL },
    ] })];
    const ui = scriptedUI(["1. Skip this question", "Submit answers"]);
    const results = submittedResults(await showRpcQuestionnaire(ui, questions), questions);
    expect(results[0]?.answers).toEqual([
      { kind: "option", label: "Skip this question", optionIndex: 1 },
    ]);
  });

  test("accepts written answers directly from T3 without guessing an option", async () => {
    const questions = [question()];
    const ui = scriptedUI([" Vim\nwith custom bindings ", "Submit answers"]);
    const results = submittedResults(await showRpcQuestionnaire(ui, questions), questions);
    expect(results[0]?.answers).toEqual([{ kind: "custom", label: "Vim\nwith custom bindings" }]);
    expect(ui.input).not.toHaveBeenCalled();
  });

  test("supports the explicit written-answer input with multiline text", async () => {
    const questions = [question()];
    const ui = scriptedUI([CUSTOM_OPTION_LABEL, "Submit answers"], [" First line\nSecond line "]);
    const results = submittedResults(await showRpcQuestionnaire(ui, questions), questions);
    expect(results[0]?.answers).toEqual([{ kind: "custom", label: "First line\nSecond line" }]);
    expect(ui.input.mock.calls[0]?.[0]).toContain(questions[0]!.question);
    // T3 uses a nonempty placeholder as the question body instead of the title.
    expect(ui.input.mock.calls[0]?.[1]).toBe("");
  });

  test("cancelled or blank written input returns to the question", async () => {
    const ui = scriptedUI([
      CUSTOM_OPTION_LABEL, CUSTOM_OPTION_LABEL, "   ", "1. Vim", "Submit answers",
    ], [undefined, "  \n "]);
    const results = submittedResults(await showRpcQuestionnaire(ui, [question()]), [question()]);
    expect(results[0]?.answers[0]?.label).toBe("Vim");
    expect(ui.select).toHaveBeenCalledTimes(5);
  });

  test("multi-choice toggles options and combines selected and written answers", async () => {
    const questions = [question({ type: "multiple" })];
    const ui = scriptedUI([
      "[ ] 2. Emacs", "[ ] 1. Vim", "[x] 2. Emacs",
      CUSTOM_OPTION_LABEL, "Done selecting", "Submit answers",
    ], ["Also Helix"]);
    const results = submittedResults(await showRpcQuestionnaire(ui, questions), questions);

    expect(results[0]?.answers).toEqual([
      { kind: "option", label: "Vim", optionIndex: 1 },
      { kind: "custom", label: "Also Helix" },
    ]);
    expect(ui.select.mock.calls[1]?.[1]).toContain("[x] 2. Emacs");
    expect(ui.select.mock.calls[4]?.[0]).toContain("Also Helix");
  });

  test("multi-choice supports native written answers and removing them", async () => {
    const questions = [question({ type: "multiple" })];
    const ui = scriptedUI([
      "Custom text", "[ ] 2. Emacs", "Remove written answer", "Done selecting", "Submit answers",
    ]);
    const results = submittedResults(await showRpcQuestionnaire(ui, questions), questions);
    expect(results[0]?.answers).toEqual([{ kind: "option", label: "Emacs", optionIndex: 2 }]);
  });

  test("Done selecting without selections leaves the question unanswered", async () => {
    const questions = [question({ type: "multiple" })];
    const ui = scriptedUI(["Done selecting", "Submit answers"]);
    const results = submittedResults(await showRpcQuestionnaire(ui, questions), questions);
    expect(results[0]?.answered).toBe(false);
  });

  test("skipping clears both selected and written multi-choice answers", async () => {
    const questions = [question({ type: "multiple" })];
    const ui = scriptedUI(["[ ] 1. Vim", "Custom text", "Skip this question", "Submit answers"]);
    const results = submittedResults(await showRpcQuestionnaire(ui, questions), questions);
    expect(results[0]?.answers).toEqual([]);
  });

  test("review can change one answer while preserving other questions", async () => {
    const questions = twoQuestions();
    const ui = scriptedUI([
      "1. Vim", "2. Fish", "Change 1. Editor", "Replacement text", "Submit answers",
    ]);
    const results = submittedResults(await showRpcQuestionnaire(ui, questions), questions);
    expect(results[0]?.answers).toEqual([{ kind: "custom", label: "Replacement text" }]);
    expect(results[1]?.answers[0]?.label).toBe("Fish");
    expect(ui.select.mock.calls[3]?.[0]).toContain("Current answer:");
    expect(ui.select.mock.calls[3]?.[1]).toContain("Keep current answer");
  });

  test("review can retain, replace, or skip a previous answer", async () => {
    const questions = [question()];
    const ui = scriptedUI([
      "Custom text", "Change 1. Editor", "Keep current answer",
      "Change 1. Editor", "2. Emacs", "Change 1. Editor", "Skip this question", "Submit answers",
    ]);
    const results = submittedResults(await showRpcQuestionnaire(ui, questions), questions);
    expect(ui.select.mock.calls[5]?.[0]).toContain("Emacs");
    expect(ui.select.mock.calls[5]?.[0]).not.toContain("Custom text");
    expect(results[0]?.answers).toEqual([]);
  });

  test("review controls remain unique for questions with identical labels", async () => {
    const questions = twoQuestions().map((question) => ({ ...question, label: "Same" }));
    const ui = scriptedUI([
      "1. Vim", "2. Fish", "Change 2. Same", "1. Zsh", "Submit answers",
    ]);
    const results = submittedResults(await showRpcQuestionnaire(ui, questions), questions);
    expect(results[0]?.answers[0]?.label).toBe("Vim");
    expect(results[1]?.answers[0]?.label).toBe("Zsh");
  });

  test("review never treats arbitrary written text as confirmation", async () => {
    const ui = scriptedUI(["1. Vim", "yes", "Submit answers"]);
    expect((await showRpcQuestionnaire(ui, [question()])).kind).toBe("submitted");
    expect(ui.select).toHaveBeenCalledTimes(3);
  });

  test.each([
    ["question", [undefined]],
    ["review", ["1. Vim", undefined]],
    ["decline action", ["1. Vim", "Decline questionnaire"]],
    ["edit", ["1. Vim", "Change 1. Editor", undefined]],
  ] as Array<[string, Selection[]]>)("dismissal at %s discards the questionnaire", async (_stage, selections) => {
    const ui = scriptedUI(selections);
    expect(await showRpcQuestionnaire(ui, [question()])).toEqual({ kind: "declined" });
  });

  test("pre-aborted requests open no UI", async () => {
    const controller = new AbortController();
    controller.abort();
    const ui = scriptedUI([]);
    expect(await showRpcQuestionnaire(ui, [question()], controller.signal)).toEqual({ kind: "cancelled" });
    expect(ui.select).not.toHaveBeenCalled();
  });

  test.each(["question", "review", "edit"])("abort during %s stops further prompts", async (stage) => {
    const controller = new AbortController();
    const abort: Selection = () => { controller.abort(); return "Submit answers"; };
    const ui = scriptedUI(stage === "question" ? [abort]
      : stage === "review" ? ["1. Vim", abort]
      : ["1. Vim", "Change 1. Editor", abort]);
    expect(await showRpcQuestionnaire(ui, [question()], controller.signal)).toEqual({ kind: "cancelled" });
    for (const call of ui.select.mock.calls) expect(call[2]?.signal).toBe(controller.signal);
  });

  test("abort during written input returns cancelled, not declined or submitted", async () => {
    const controller = new AbortController();
    const ui = scriptedUI([CUSTOM_OPTION_LABEL]);
    ui.input.mockImplementation(async (_title, _placeholder, opts) => {
      expect(opts?.signal).toBe(controller.signal);
      controller.abort();
      return "Late answer";
    });
    expect(await showRpcQuestionnaire(ui, [question()], controller.signal)).toEqual({ kind: "cancelled" });
    expect(ui.select).toHaveBeenCalledTimes(1);
  });

  test("UI failures propagate instead of pretending no UI was available", async () => {
    const ui = scriptedUI([]);
    ui.select.mockImplementation(async () => { throw new Error("RPC disconnected"); });
    await expect(showRpcQuestionnaire(ui, [question()])).rejects.toThrow("RPC disconnected");
  });
});

describe("ask_user mode routing", () => {
  test("registered tool uses RPC prompts and retains the structured result contract", async () => {
    const ui = scriptedUI(["2. Emacs", "Submit answers"]);
    const result = await executeTool(ui);
    expect(result.details?.status).toBe("submitted");
    expect(result.details?.questions[0]?.answers[0]).toEqual({
      kind: "option", label: "Emacs", optionIndex: 2,
    });
    expect(result.content[0]).toEqual({ type: "text", text: "editor — Which editor should be used?:\n  Emacs" });
    expect(ui.custom).not.toHaveBeenCalled();
  });

  test("registered tool returns empty answers when declined after partial input", async () => {
    const ui = scriptedUI(["1. Vim", undefined]);
    const result = await executeTool(ui, twoQuestions());
    expect(result.details?.status).toBe("declined");
    expect(result.details?.questions.every((question) => !question.answered)).toBe(true);
  });

  test("registered tool discards partial answers on cancellation", async () => {
    const controller = new AbortController();
    const ui = scriptedUI(["1. Vim", () => { controller.abort(); return undefined; }]);
    const result = await executeTool(ui, twoQuestions(), "rpc", controller.signal);
    expect(result.details?.status).toBe("cancelled");
    expect(result.details?.questions.every((question) => !question.answered)).toBe(true);
  });

  test("terminal mode still uses the existing custom questionnaire", async () => {
    const ui = scriptedUI([]);
    ui.custom.mockResolvedValue({ kind: "submitted", answers: [{ selected: new Set([0]) }] });
    const result = await executeTool(ui, [question()], "tui");
    expect(result.details?.status).toBe("submitted");
    expect(result.details?.questions[0]?.answers[0]?.label).toBe("Vim");
    expect(ui.custom).toHaveBeenCalledTimes(1);
    expect(ui.select).not.toHaveBeenCalled();
  });

  test.each(["print", "json"] as const)("%s mode remains non-interactive", async (mode) => {
    const ui = scriptedUI([]);
    const result = await executeTool(ui, [question()], mode);
    expect(result.details?.status).toBe("no_ui");
    expect(ui.custom).not.toHaveBeenCalled();
    expect(ui.select).not.toHaveBeenCalled();
  });

  test("a host without UI returns no_ui even if its mode is rpc", async () => {
    const ui = scriptedUI([]);
    expect((await executeTool(ui, [question()], "rpc", undefined, false)).details?.status).toBe("no_ui");
  });

  test("pre-aborted tool calls never display a question", async () => {
    const controller = new AbortController();
    controller.abort();
    const ui = scriptedUI([]);
    expect((await executeTool(ui, [question()], "rpc", controller.signal)).details?.status).toBe("cancelled");
    expect(ui.select).not.toHaveBeenCalled();
  });

  test("validation still rejects duplicate ids before opening UI", async () => {
    const ui = scriptedUI([]);
    await expect(executeTool(ui, [question(), question()])).rejects.toThrow("unique question ids");
    expect(ui.select).not.toHaveBeenCalled();
  });
});
