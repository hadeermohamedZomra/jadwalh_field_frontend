"use client";

import { useState, useCallback } from "react";
import { Gift, Copy, Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Modal } from "@jadwalh-field/ui";

interface ReferAFriendModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const REFERRAL_LINK = "https://app.sanedservices.com/r/MO-7741";

export function ReferAFriendModal({ isOpen, onClose }: ReferAFriendModalProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(REFERRAL_LINK);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const input = document.createElement("input");
      input.value = REFERRAL_LINK;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, []);

  const handleShareWhatsApp = useCallback(() => {
    const text = encodeURIComponent(
      `Check out Saned Home Services! Use my referral link to get 15% off your first service: ${REFERRAL_LINK}`
    );
    window.open(`https://wa.me/?text=${text}`, "_blank", "noopener,noreferrer");
  }, []);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t("referAFriend.title", "Refer a Friend")}
      maxWidth="480px"
      closeButtonLabel={t("referAFriend.close", "Close")}
    >
      <div className="flex flex-col">
        {/* Hero section */}
        <div className="flex flex-col items-center text-center pt-2 pb-5">
          <span className="flex items-center justify-center w-[52px] h-[52px] rounded-full bg-[#efeeff] text-[#4f46e5] mb-3">
            <Gift className="w-6 h-6" strokeWidth={1.5} />
          </span>
          <p className="text-base font-bold text-[#111827]">
            {t("referAFriend.reward", "Give 15% off, get 150 SAR credit")}
          </p>
          <p className="mt-2 text-[13px] leading-[1.5] text-[#6b7280]">
            {t(
              "referAFriend.note",
              "Share your link — your friend gets a discount on their first service, and you earn credit."
            )}
          </p>
        </div>

        {/* Referral link */}
        <label className="mb-2 text-[13px] font-medium text-[#374151]">
          {t("referAFriend.linkLabel", "Your referral link")}
        </label>
        <div className="flex gap-2">
          <input
            readOnly
            value={REFERRAL_LINK}
            className="flex-1 min-w-0 h-10 px-3 rounded-lg border border-[#d1d5db] bg-[#f9fafb] text-[13px] text-[#374151] outline-none select-all"
          />
          <button
            onClick={handleCopy}
            aria-label={t("referAFriend.copyLink", "Copy link")}
            className="flex items-center justify-center w-10 h-10 rounded-lg border border-[#d1d5db] bg-white text-[#374151] hover:bg-[#f3f4f6] transition-colors cursor-pointer shrink-0"
          >
            {copied ? (
              <Check className="w-4 h-4 text-[#15803d]" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Action buttons */}
        <div className="flex gap-2 mt-5">
          <button
            onClick={handleShareWhatsApp}
            className="flex-1 inline-flex items-center justify-center gap-2 h-9 rounded-md px-[15px] bg-[#111827] text-white text-sm font-medium hover:bg-black transition-colors cursor-pointer border-none"
          >
            {t("referAFriend.shareWhatsApp", "Share on WhatsApp")}
          </button>
          <button
            onClick={handleCopy}
            className="flex-1 inline-flex items-center justify-center gap-2 h-9 rounded-md px-[15px] bg-white text-[#374151] text-sm font-medium border border-[#d1d5db] hover:bg-[#f9fafb] transition-colors cursor-pointer"
          >
            {copied
              ? t("referAFriend.copied", "Copied!")
              : t("referAFriend.copyLink", "Copy link")}
          </button>
        </div>
      </div>
    </Modal>
  );
}
