import { useIntl } from "react-intl";
import { HiPlus } from "react-icons/hi2";
import { TagBadge } from "@jadwalh-field/ui";
import type { ClientDetail } from "../types";

interface ClientInfoCardProps {
    client: ClientDetail;
}

export function ClientInfoCard({ client }: ClientInfoCardProps) {
    const intl = useIntl();

    return (
        <div className="w-full bg-[#F9FAFB] rounded-lg border-[0.5px] border-[#3C3C434A]">
            <div className="flex flex-col px-6 py-3 rounded-t-lg bg-[#F9FAFB]">
                <h2 className="text-lg text-[#111827] font-semibold">
                    {client.name}
                </h2>
                <p className="text-sm text-[#6B7280]">{client.company}</p>
            </div>
            <div className="px-6 pb-4 flex items-center gap-2 flex-wrap">
                {client.tags.map((tag) => (
                    <TagBadge key={tag.id} label={tag.label} size="sm" />
                ))}
                <button
                    type="button"
                    className="inline-flex items-center gap-1 h-5 px-2 text-[10px] font-medium border border-dashed border-gray-300 text-gray-400 hover:border-gray-400 hover:text-gray-500 transition-colors cursor-pointer bg-transparent"
                >
                    <HiPlus className="w-2.5 h-2.5" />
                    {intl.formatMessage({ id: "client.details.addTag" })}
                </button>
            </div>
        </div>
    );
}
