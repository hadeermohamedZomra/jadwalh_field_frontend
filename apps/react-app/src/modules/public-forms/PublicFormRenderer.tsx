import { useEffect, useMemo, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { SyncfusionButton, SyncfusionInput } from "@jadwalh-field/ui";
import { useSubmitPublicForm } from "@/services/forms-service";
import type {
  HydratedBuilderQuestion,
  HydratedBuilderSection,
  HydratedFormData,
} from "../settings/components/requestsBookings/form-builder-hydrate";
import { FormBuilderConfirmationPreview } from "../settings/components/requestsBookings/FormBuilderConfirmationPreview";
import { hasConfirmationRedirect } from "../settings/components/requestsBookings/form-builder-confirmation";
import { FormQuestionType } from "../settings/components/requestsBookings/form-question-type-enum";
import { PublicFormQuestionField } from "./PublicFormQuestionField";
import {
  defaultAnswerForQuestion,
  validatePublicAnswer,
  type PublicAnswer,
  type PublicFormAnswers,
} from "./public-form-values";

export interface PublicFormRendererProps {
  formUuid: string;
  formTitle: string;
  hydrated: HydratedFormData;
  formPagesEnabled: boolean;
  showPostalCodeIntro: boolean;
}

const POSTAL_KEY = "__postal_code";

function sectionsWithQuestions(all: HydratedBuilderSection[]) {
  return all.filter((section) => section.questions.length > 0);
}

function serializeAnswer(answer: PublicAnswer): unknown {
  if (Array.isArray(answer)) {
    return answer.map((item) => {
      if (item && typeof item === "object" && "file" in item && "name" in item) {
        return { name: item.name, size: item.size, url: item.url };
      }
      return item;
    });
  }
  return answer;
}

export function PublicFormRenderer({
  formUuid,
  formTitle,
  hydrated,
  formPagesEnabled,
  showPostalCodeIntro,
}: PublicFormRendererProps) {
  const intl = useIntl();
  const contentRef = useRef<HTMLDivElement>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [pastPostalIntro, setPastPostalIntro] = useState(false);
  const [postalCode, setPostalCode] = useState("");
  const [answers, setAnswers] = useState<PublicFormAnswers>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const populatedSections = useMemo(
    () => sectionsWithQuestions(hydrated.sections),
    [hydrated.sections],
  );
  const allQuestions = useMemo(
    () => populatedSections.flatMap((section) => section.questions),
    [populatedSections],
  );

  useEffect(() => {
    setAnswers((prev) => {
      let changed = false;
      const next: PublicFormAnswers = { ...prev };
      for (const question of allQuestions) {
        if (!(question.id in next)) {
          next[question.id] = defaultAnswerForQuestion(question);
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [allQuestions, intl]);

  const submitMutation = useSubmitPublicForm(formUuid);

  const onPostalStep = showPostalCodeIntro && !pastPostalIntro;
  const totalSteps = populatedSections.length;
  const safeStep = formPagesEnabled
    ? Math.min(stepIndex, Math.max(0, totalSteps - 1))
    : 0;

  const visibleSections = onPostalStep
    ? []
    : formPagesEnabled
      ? populatedSections.slice(safeStep, safeStep + 1)
      : populatedSections;

  const showSectionStepDots =
    !onPostalStep && !submitted && formPagesEnabled && totalSteps > 0;

  const isLastQuestionStep = safeStep >= totalSteps - 1;
  const isFirstQuestionStep = safeStep <= 0;

  const showFooterNav =
    !submitted &&
    (onPostalStep ||
      totalSteps > 0 ||
      (!onPostalStep && populatedSections.length === 0 && !showPostalCodeIntro));

  const showBackButton =
    onPostalStep
      ? false
      : showPostalCodeIntro && isFirstQuestionStep
        ? pastPostalIntro
        : formPagesEnabled && !isFirstQuestionStep;

  const nextLabelId = onPostalStep
    ? "settings.requestsBookings.previewNext"
    : !formPagesEnabled || isLastQuestionStep
      ? "settings.requestsBookings.previewSubmit"
      : "settings.requestsBookings.previewNext";

  const scrollToTop = () => {
    contentRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const validateQuestions = (questions: HydratedBuilderQuestion[]) => {
    const nextErrors: Record<string, string> = {};
    for (const question of questions) {
      const message = validatePublicAnswer(question, answers[question.id], intl);
      if (message) nextErrors[question.id] = message;
    }
    return { errors: nextErrors, valid: Object.keys(nextErrors).length === 0 };
  };

  const setAnswer = (questionId: string, value: PublicAnswer) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
    setErrors((prev) => {
      if (!(questionId in prev)) return prev;
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
  };

  const handleSubmit = () => {
    if (submitMutation.isPending || submitted) return;
    const { errors: allErrors, valid } = validateQuestions(allQuestions);
    setErrors(allErrors);
    if (!valid) {
      scrollToTop();
      return;
    }
    const answersPayload: Record<string, unknown> = {};
    for (const question of allQuestions) {
      answersPayload[question.id] = serializeAnswer(answers[question.id]);
    }
    submitMutation.mutate(
      {
        answers: answersPayload,
        postal_code:
          showPostalCodeIntro && postalCode.trim() ? postalCode.trim() : null,
      },
      {
        onSuccess: () => {
          setSubmitted(true);
          if (hasConfirmationRedirect(hydrated.confirmation)) {
            window.location.href = hydrated.confirmation.redirectUrl;
          }
        },
      },
    );
  };

  const handleNext = () => {
    if (onPostalStep) {
      if (!postalCode.trim()) {
        setErrors({
          [POSTAL_KEY]: intl.formatMessage({
            id: "settings.requestsBookings.fieldRequired",
          }),
        });
        return;
      }
      setErrors({});
      setPastPostalIntro(true);
      setStepIndex(0);
      scrollToTop();
      return;
    }

    const visibleQuestions = visibleSections.flatMap(
      (section) => section.questions,
    );
    const { errors: stepErrors, valid } = validateQuestions(visibleQuestions);
    setErrors(stepErrors);
    if (!valid) {
      scrollToTop();
      return;
    }

    if (!formPagesEnabled || isLastQuestionStep) {
      handleSubmit();
      return;
    }
    setStepIndex((index) => Math.min(totalSteps - 1, index + 1));
    scrollToTop();
  };

  const handleBack = () => {
    if (pastPostalIntro && isFirstQuestionStep && showPostalCodeIntro) {
      setPastPostalIntro(false);
      setStepIndex(0);
      scrollToTop();
      return;
    }
    if (formPagesEnabled && !isFirstQuestionStep) {
      setStepIndex((index) => Math.max(0, index - 1));
      scrollToTop();
    }
  };

  const renderQuestion = (question: HydratedBuilderQuestion) => {
    const error = errors[question.id];
    return (
      <div key={question.id} className="flex w-full min-w-0 flex-col gap-2">
        {question.questionTitle ? (
          <p className="text-sm font-medium text-[#1E3A5F]">
            {question.questionTitle}
            {question.required ? (
              <span className="text-red-500 ms-0.5" aria-hidden>
                *
              </span>
            ) : null}
          </p>
        ) : null}
        <PublicFormQuestionField
          question={question}
          value={answers[question.id]}
          onChange={(value) => setAnswer(question.id, value)}
          error={error}
        />
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
      </div>
    );
  };

  const renderSection = (section: HydratedBuilderSection) => (
    <section key={section.id} className="flex flex-col gap-5 min-w-0 w-full">
      {section.title ? (
        <h2 className="text-base font-semibold text-[#1E3A5F]">{section.title}</h2>
      ) : null}
      <div className="flex flex-col gap-5 min-w-0 w-full">
        {section.questions.map((question, index) => {
          const isFirstName =
            question.type === FormQuestionType.FirstName;
          const nextQuestion = section.questions[index + 1];
          const isLastNamePair =
            isFirstName &&
            nextQuestion &&
            nextQuestion.type === FormQuestionType.LastName;

          if (isLastNamePair) {
            return (
              <div
                key={`${question.id}-${nextQuestion.id}`}
                className="grid w-full min-w-0 grid-cols-1 gap-5 @md:grid-cols-2"
              >
                {renderQuestion(question)}
                {renderQuestion(nextQuestion)}
              </div>
            );
          }

          const isSecondInPair =
            question.type === FormQuestionType.LastName &&
            index > 0 &&
            section.questions[index - 1].type === FormQuestionType.FirstName;
          if (isSecondInPair) return null;

          return renderQuestion(question);
        })}
      </div>
    </section>
  );

  return (
    <div
      className="mx-auto flex w-full min-w-0 flex-col overflow-hidden rounded-lg border border-[#E5E7EB] bg-white shadow-sm"
      style={{ maxWidth: "720px" }}
    >
      <div className="border-b border-[#E5E7EB] px-6 pb-4 pt-8 text-center">
        <h1 className="text-xl font-semibold text-[#111827]">{formTitle}</h1>
        {showSectionStepDots ? (
          <div
            className="mt-5 flex justify-center gap-1.5"
            role="tablist"
            aria-label={intl.formatMessage({
              id: "settings.requestsBookings.previewStepsAria",
            })}
          >
            {populatedSections.map((section, index) => (
              <div
                key={section.id}
                role="tab"
                aria-selected={index === safeStep}
                className={`h-1.5 flex-1 max-w-[72px] rounded-full transition-colors ${
                  index === safeStep ? "bg-[#1E3A5F]" : "bg-[#E5E7EB]"
                }`}
              />
            ))}
          </div>
        ) : null}
      </div>

      <div ref={contentRef} className="flex w-full min-w-0 flex-col gap-8 overflow-y-auto px-6 py-6">
        {submitted ? (
          <FormBuilderConfirmationPreview
            config={hydrated.confirmation}
            showSectionLabel={false}
          />
        ) : onPostalStep ? (
          <div className="flex flex-col gap-2">
            <div className="flex w-full min-w-0 flex-col gap-4 rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-sm">
              <h2 className="m-0 text-base font-semibold text-[#1E3A5F]">
                {intl.formatMessage({
                  id: "settings.requestsBookings.preview.postalIntroTitle",
                })}
              </h2>
              <SyncfusionInput
                fullWidth
                error={errors[POSTAL_KEY] != null}
                value={postalCode}
                change={(e: { value?: string }) => {
                  setPostalCode(String(e.value ?? ""));
                  setErrors((prev) => {
                    if (!(POSTAL_KEY in prev)) return prev;
                    const next = { ...prev };
                    delete next[POSTAL_KEY];
                    return next;
                  });
                }}
                placeholder={intl.formatMessage({
                  id: "settings.requestsBookings.preview.postalZipPlaceholder",
                })}
              />
            </div>
            {errors[POSTAL_KEY] ? (
              <p className="text-sm text-red-600">{errors[POSTAL_KEY]}</p>
            ) : null}
          </div>
        ) : visibleSections.length === 0 ? (
          <p className="py-12 text-center text-sm text-[#9CA3AF]">
            {intl.formatMessage({
              id: "settings.requestsBookings.previewEmptyForm",
            })}
          </p>
        ) : (
          visibleSections.map(renderSection)
        )}
      </div>

      {showFooterNav ? (
        <div className="flex items-center justify-between gap-4 border-t border-[#E5E7EB] px-6 py-4">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[#9CA3AF]">
            {intl.formatMessage({
              id: "settings.requestsBookings.previewPoweredBy",
            })}
          </p>
          <div className="flex items-center gap-2">
            {showBackButton ? (
              <SyncfusionButton
                variant="outline"
                className="min-w-[88px] rounded-lg"
                style={{ boxShadow: "none" }}
                onClick={handleBack}
              >
                {intl.formatMessage({
                  id: "settings.requestsBookings.previewBack",
                })}
              </SyncfusionButton>
            ) : null}
            <SyncfusionButton
              variant="primary"
              className="min-w-[88px] rounded-lg"
              style={{ boxShadow: "none" }}
              onClick={handleNext}
              disabled={submitMutation.isPending}
            >
              {intl.formatMessage({
                id: submitMutation.isPending ? "loading" : nextLabelId,
              })}
            </SyncfusionButton>
          </div>
        </div>
      ) : null}
    </div>
  );
}
