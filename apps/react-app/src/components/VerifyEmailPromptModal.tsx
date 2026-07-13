import { useIntl } from "react-intl";
import { useMutation } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { Modal, SyncfusionButton } from "@jadwalh-field/ui";
import { teamService } from "@/services/team-service";
import { getProfileData } from "@/store/profile.slice";
import { resolveProfileUserId } from "@/utils/profile-email-verification";

export interface VerifyEmailPromptModalProps {
  isOpen: boolean;
  email: string;
  onClose: () => void;
}


export function VerifyEmailPromptModal({
  isOpen,
  email,
  onClose,
}: VerifyEmailPromptModalProps) {
  const intl = useIntl();
  const profileData = useSelector(getProfileData);
  const profileUserId = resolveProfileUserId(profileData);

  const { mutateAsync: sendVerificationEmail, isPending: isSending } =
    useMutation({
      mutationFn: (userId: number) => teamService.sendVerificationEmail(userId),
      onError: (err) => {
        const backendMessage =
          err != null &&
          typeof err === "object" &&
          "response" in err &&
          err.response != null &&
          typeof err.response === "object" &&
          "data" in err.response &&
          err.response.data != null &&
          typeof err.response.data === "object" &&
          "error" in err.response.data &&
          typeof (err.response.data as Record<string, unknown>).error === "string"
            ? (err.response.data as Record<string, unknown>).error as string
            : null;
        toast.error(backendMessage);
      },
    });

  const handleVerifyNow = async () => {
    if (!email.trim() || profileUserId == null) {
      if (profileUserId == null) {
        toast.error(intl.formatMessage({ id: "auth.errorGeneric" }));
      }
      return;
    }
    try {
      await sendVerificationEmail(profileUserId);
      toast.success(
        intl.formatMessage({ id: "auth.verifyEmailPrompt.sent" }),
      );
    } finally {
      onClose();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (isSending) return;
        onClose();
      }}
      title={intl.formatMessage({ id: "auth.verifyEmailPrompt.title" })}
      maxWidth="520px"
      closeButtonLabel={intl.formatMessage({ id: "cancel" })}
      footer={
        <>
          <SyncfusionButton variant="outline" onClick={onClose} disabled={isSending}>
            {intl.formatMessage({ id: "cancel" })}
          </SyncfusionButton>
          <SyncfusionButton
            variant="primary"
            className="client-form-header-primary-accent"
            onClick={() => void handleVerifyNow()}
            disabled={isSending || !email.trim() || profileUserId == null}
          >
            {isSending
              ? intl.formatMessage({ id: "auth.sendingCode" })
              : intl.formatMessage({ id: "auth.verifyEmailPrompt.verifyNow" })}
          </SyncfusionButton>
        </>
      }
    >
      <p className="text-sm text-[#374151] mb-5">
        {intl.formatMessage({ id: "auth.verifyEmailPrompt.description" })}
      </p>
    </Modal>
  );
}
