import { useIntl } from "react-intl";
import { useCallback, useId, useMemo, useState } from "react";
import {
  FormLabel,
  Modal,
  SyncfusionButton,
  SyncfusionCheckbox,
  SyncfusionInput,
} from "@jadwalh-field/ui";
import { toast } from "react-toastify";

export interface CalendarSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SUBSCRIPTION_PATH = "calendar/ical/subscribe";

export function CalendarSyncModal({ isOpen, onClose }: CalendarSyncModalProps) {
  const intl = useIntl();
  const baseUrl = useMemo(() => {
    if (typeof window === "undefined") return "";
    return `${window.location.origin}/${SUBSCRIPTION_PATH}`;
  }, []);

  const [syncTasks, setSyncTasks] = useState(true);
  const [syncReminders, setSyncReminders] = useState(true);
  const [syncEvents, setSyncEvents] = useState(true);
  const [syncVisits, setSyncVisits] = useState(true);
  const [syncRequests, setSyncRequests] = useState(true);

  const subscriptionUrl = baseUrl;
  const urlInputId = useId();

  const copyUrl = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(subscriptionUrl);
      toast.success(
        intl.formatMessage({ id: "client.details.copiedToClipboard" }),
      );
    } catch {
      toast.error(intl.formatMessage({ id: "settings.calendar.copyFailed" }));
    }
  }, [intl, subscriptionUrl]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={intl.formatMessage({ id: "settings.calendar.syncModalTitle" })}
      maxWidth="560px"
      closeButtonLabel={intl.formatMessage({ id: "settings.calendar.modalClose" })}
    >
      <div className="flex flex-col gap-4 text-sm text-[#374151]">
        <p className="leading-relaxed">
          {intl.formatMessage({ id: "settings.calendar.syncModalIntro" })}
        </p>
        <p className="leading-relaxed">
          {intl.formatMessage({ id: "settings.calendar.syncModalInstructions" })}
        </p>

        <div>
          <p className="mb-2 font-medium text-[#111827]">
            {intl.formatMessage({ id: "settings.calendar.syncWhatToSync" })}
          </p>
          <ul className="flex flex-col gap-2">
            <li>
              <SyncfusionCheckbox
                label={intl.formatMessage({ id: "settings.calendar.syncTasks" })}
                checked={syncTasks}
                change={(c) => setSyncTasks(c)}
              />
            </li>
            <li>
              <SyncfusionCheckbox
                label={intl.formatMessage({
                  id: "settings.calendar.syncReminders",
                })}
                checked={syncReminders}
                change={(c) => setSyncReminders(c)}
              />
            </li>
            <li>
              <SyncfusionCheckbox
                label={intl.formatMessage({ id: "settings.calendar.syncEvents" })}
                checked={syncEvents}
                change={(c) => setSyncEvents(c)}
              />
            </li>
            <li>
              <SyncfusionCheckbox
                label={intl.formatMessage({ id: "settings.calendar.syncVisits" })}
                checked={syncVisits}
                change={(c) => setSyncVisits(c)}
              />
            </li>
            <li>
              <SyncfusionCheckbox
                label={intl.formatMessage({
                  id: "settings.calendar.syncRequests",
                })}
                checked={syncRequests}
                change={(c) => setSyncRequests(c)}
              />
            </li>
          </ul>
        </div>

        <div className="border-t border-[#E5E7EB] pt-4">
          <p className="mb-3 text-sm font-medium text-[#111827]">
            {intl.formatMessage({ id: "settings.calendar.copyUrlHint" })}
          </p>
          <div className="flex flex-wrap items-stretch gap-2">
            <div className="min-w-0 flex-1">
              <FormLabel
                htmlFor={urlInputId}
                className="mb-1.5 block text-sm font-medium text-[#111827]"
              >
                {intl.formatMessage({
                  id: "settings.calendar.subscriptionUrlLabel",
                })}
              </FormLabel>
              <SyncfusionInput
                id={urlInputId}
                type="text"
                value={subscriptionUrl}
                htmlAttributes={{ readOnly: "readOnly" }}
                fullWidth
                className="w-full"
              />
            </div>
            <SyncfusionButton type="button" variant="primary" onClick={copyUrl}>
              {intl.formatMessage({ id: "settings.calendar.copy" })}
            </SyncfusionButton>
          </div>
        </div>
      </div>
    </Modal>
  );
}
