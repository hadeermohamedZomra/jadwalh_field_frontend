import { useMemo, useState, type ChangeEvent } from "react";
import { FiMoreHorizontal } from "react-icons/fi";
import { AddActionPlusIcon, Modal } from "@jadwalh-field/ui";

const MAX_FILES = 3;

interface ServiceItem {
    id: string;
    title: string;
    description: string;
    qty: number;
    unitPrice: number;
}

const currency = (value: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);

export function ProductAndService() {
    const [isOpen, setIsOpen] = useState(false);
    const [images, setImages] = useState<File[]>([]);
    const [fileError, setFileError] = useState("");

    const items: ServiceItem[] = useMemo(
        () => [
            {
                id: "1",
                title: "Assessment visit",
                description:
                    "Organize a meeting to discuss milestones and next steps for the project.Organize a meeting to discuss milestones and next steps for the project.",
                qty: 20,
                unitPrice: 234,
            },
            {
                id: "2",
                title: "Assessment visit",
                description:
                    "Organize a meeting to discuss milestones and next steps for the project.Organize a meeting to discuss milestones and next steps for the project.",
                qty: 20,
                unitPrice: 234,
            },
        ],
        []
    );

    const subtotal = items.reduce((sum, item) => sum + item.qty * item.unitPrice, 0);
    const discount = 0;
    const vat = 80;
    const total = subtotal - discount + vat;

    const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files) return;
        const next = Array.from(e.target.files).filter((file) => file.type.startsWith("image/"));
        if (images.length + next.length > MAX_FILES) {
            setFileError("You can upload up to 3 images.");
            e.target.value = "";
            return;
        }
        setFileError("");
        setImages((prev) => [...prev, ...next]);
        e.target.value = "";
    };

    return (
        <div className="flex flex-col gap-6">
            <div className="rounded-xl border border-gray-200 bg-white">
                <div className="border-b border-gray-100 px-4 py-3 text-sm font-semibold text-gray-800">
                    Product / Service
                </div>
                <div className="flex flex-col items-center justify-center gap-3 px-6 py-10 text-center">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 bg-gray-50">
                        <div className="h-4 w-4 rounded bg-gray-300" />
                    </div>
                    <p className="max-w-sm text-sm text-gray-500">
                        Visit the property to assess the job before you do the work
                    </p>
                    <button
                        type="button"
                        className="app-btn-focus-ring-primary inline-flex items-center gap-2 rounded-lg border border-[#4F46E5] bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground"
                        onClick={() => setIsOpen(true)}
                    >
                        <AddActionPlusIcon className="text-current" />
                        Add new service
                    </button>
                </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white">
                <div className="border-b border-gray-100 px-4 py-3 text-sm font-semibold text-gray-800">
                    Product / Service
                </div>
                <div className="flex flex-col gap-4 px-4 py-4">
                    {items.map((item) => (
                        <div
                            key={item.id}
                            className="flex items-start justify-between gap-4 rounded-lg border border-gray-100 bg-gray-50 px-4 py-3"
                        >
                            <div className="min-w-0">
                                <div className="text-sm font-semibold text-gray-900">{item.title}</div>
                                <p className="mt-1 text-xs text-gray-500 line-clamp-2">
                                    {item.description}
                                </p>
                                <div className="mt-2 text-xs font-semibold text-gray-800">
                                    {item.qty} x {currency(item.unitPrice)} ={" "}
                                    {currency(item.qty * item.unitPrice)}
                                </div>
                            </div>
                            <button
                                type="button"
                                className="flex h-7 w-7 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100"
                            >
                                <FiMoreHorizontal size={16} />
                            </button>
                        </div>
                    ))}

                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700"
                            onClick={() => setIsOpen(true)}
                        >
                            <AddActionPlusIcon className="text-current" />
                            Add new service
                        </button>
                        <button
                            type="button"
                            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700"
                        >
                            <AddActionPlusIcon className="text-current" />
                            Add optional line item
                        </button>
                        <button
                            type="button"
                            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700"
                        >
                            <AddActionPlusIcon className="text-current" />
                            Add text
                        </button>
                    </div>
                </div>

                <div className="border-t border-gray-100 px-4 py-4">
                    <div className="flex items-center justify-between text-sm text-gray-700">
                        <span>Subtotal</span>
                        <span className="font-medium">{currency(subtotal)}</span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-sm text-gray-700">
                        <span>Discount</span>
                        <button type="button" className="text-xs font-medium text-indigo-600">
                            Add discount
                        </button>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-sm text-gray-700">
                        <span>Vat</span>
                        <span className="font-medium">{currency(vat)}</span>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-sm font-semibold text-gray-900">
                        <span>Total</span>
                        <span>{currency(total)}</span>
                    </div>
                    <button type="button" className="mt-2 text-xs font-medium text-indigo-600">
                        Add deposit or payment schedule
                    </button>
                </div>
            </div>

            <Modal
                isOpen={isOpen}
                onClose={() => setIsOpen(false)}
                title="Add Service / Product"
                maxWidth="520px"
                buttons={[
                    {
                        click: () => setIsOpen(false),
                        buttonModel: {
                            content: "Cancel",
                        },
                    },
                    {
                        click: () => setIsOpen(false),
                        buttonModel: {
                            isPrimary: true,
                            content: "Save",
                        },
                    },
                ]}
            >
                <form className="flex flex-col gap-4">
                    <div className="flex flex-col gap-1">
                        <label className="text-xs font-medium text-gray-600">Name</label>
                        <input
                            className="h-9 rounded-lg border border-gray-200 px-3 text-sm outline-none"
                            placeholder=""
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <label className="text-xs font-medium text-gray-600">Details</label>
                        <textarea
                            rows={3}
                            className="rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none"
                        />
                    </div>

                    <div>
                        <div className="text-xs font-semibold text-gray-700">Pricing</div>
                        <div className="mt-2 grid grid-cols-3 gap-2">
                            <div className="flex flex-col gap-1">
                                <label className="text-[11px] text-gray-500">Qty</label>
                                <input className="h-9 rounded-lg border border-gray-200 px-2 text-sm outline-none" />
                            </div>
                            <div className="flex flex-col gap-1">
                                <label className="text-[11px] text-gray-500">Unit price</label>
                                <input className="h-9 rounded-lg border border-gray-200 px-2 text-sm outline-none" />
                            </div>
                            <div className="flex flex-col gap-1">
                                <label className="text-[11px] text-gray-500">Total</label>
                                <input className="h-9 rounded-lg border border-gray-200 px-2 text-sm outline-none" />
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-gray-700">
                            Share images of the work to be done
                        </span>
                        <span className="text-xs text-gray-400">
                            {images.length}/{MAX_FILES}
                        </span>
                    </div>

                    <div className="rounded-lg border border-dashed border-gray-200 bg-gray-50 px-4 py-5 text-center">
                        <label className="inline-flex h-[38px] items-center justify-center rounded-lg border border-indigo-600 px-3 text-sm font-medium text-indigo-600 transition-colors hover:bg-indigo-50 cursor-pointer">
                            Browse...
                            <input
                                type="file"
                                accept="image/*"
                                multiple
                                className="hidden"
                                onChange={handleFileChange}
                            />
                        </label>
                        <span className="ml-2 text-xs text-gray-400">or drop files here</span>
                    </div>
                    {fileError && <p className="text-xs text-red-500">{fileError}</p>}
                </form>
            </Modal>
        </div>
    );
}
