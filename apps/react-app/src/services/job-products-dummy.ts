import type { JobProductLineItem } from "@/modules/jobs/types";

/** Raw catalog-style rows for local UI preview (no pricing). */
export const DUMMY_JOB_PRODUCT_LINES_RAW = [
  {
    id: 1,
    item_type_key: 1,
    item_type_value: "منتج",
    name: "Headlight Bulbs لمبات إضاءة",
    description:
      "Ipsa non aut molestiae architecto sit doloremque rerum ad quo culpa nostrum placeat maxime.",
  },
  {
    id: 2,
    item_type_key: 1,
    item_type_value: "منتج",
    name: "Spark Plugs شمعات احتراق",
    description:
      "Veniam fuga sit voluptatum earum accusamus qui aut soluta molestiae placeat et.",
  },
  {
    id: 3,
    item_type_key: 1,
    item_type_value: "منتج",
    name: "Oil Change تغيير زيت",
    description:
      "Vel numquam voluptatem delectus odit qui explicabo qui.",
  },
  {
    id: 4,
    item_type_key: 1,
    item_type_value: "منتج",
    name: "Engine Tune-up ضبط محرك",
    description: "Totam nulla eum culpa ut et labore dolorem.",
  },
  {
    id: 5,
    item_type_key: 1,
    item_type_value: "منتج",
    name: "Windshield Wipers ماسحات زجاج",
    description:
      "Laudantium dolorem est vero ullam explicabo earum doloremque quis.",
  },
  {
    id: 6,
    item_type_key: 2,
    item_type_value: "خدمة",
    name: "Battery Check فحص بطارية",
    description:
      "Et pariatur sed nihil quam quis praesentium autem autem voluptatum dolore.",
  },
  {
    id: 7,
    item_type_key: 2,
    item_type_value: "خدمة",
    name: "Full Service خدمة شاملة",
    description: null,
  },
  {
    id: 8,
    item_type_key: 2,
    item_type_value: "خدمة",
    name: "Battery بطارية",
    description:
      "Dolorem officia soluta aut non temporibus dolores fuga nulla quo labore excepturi in vitae sit.",
  },
  {
    id: 9,
    item_type_key: 2,
    item_type_value: "خدمة",
    name: "Coolant سائل تبريد",
    description:
      "Quidem voluptates veritatis ullam sed adipisci voluptas vitae et nisi et sint amet quod.",
  },
  {
    id: 10,
    item_type_key: 2,
    item_type_value: "خدمة",
    name: "Engine Oil زيت محرك",
    description:
      "Omnis repellendus quibusdam provident quo quae amet omnis sit iusto eum maxime laudantium.",
  },
  {
    id: 11,
    item_type_key: 2,
    item_type_value: "خدمة",
    name: "Battery Check فحص بطارية",
    description:
      "Est odio aut ab itaque non enim voluptatem harum.",
  },
  {
    id: 12,
    item_type_key: 2,
    item_type_value: "خدمة",
    name: "Diagnostic Check فحص شامل",
    description: "Rerum blanditiis voluptas recusandae quas quaerat id.",
  },
  {
    id: 13,
    item_type_key: 2,
    item_type_value: "خدمة",
    name: "Battery بطارية",
    description:
      "Recusandae odio nihil enim et nobis illum quis sed maiores cumque.",
  },
  {
    id: 14,
    item_type_key: 2,
    item_type_value: "خدمة",
    name: "Brake Inspection فحص فرامل",
    description: null,
  },
  {
    id: 15,
    item_type_key: 1,
    item_type_value: "منتج",
    name: "Air Filter خلية هواء",
    description: null,
  },
] as const;

export function mapDummyRawToJobProductLineItems(): JobProductLineItem[] {
  return DUMMY_JOB_PRODUCT_LINES_RAW.map((row, index) => {
    const quantity = 1 + (index % 3);
    const unitCost = 400 + row.id * 12;
    const unitPrice = 500 + row.id * 18;
    const total = quantity * unitPrice;
    return {
      id: row.id,
      productId: row.id,
      name: row.name,
      quantity,
      unitCost,
      markup: 0,
      unitPrice,
      total,
      description: row.description ?? undefined,
      attachments: [],
      itemTypeKey: row.item_type_key,
      itemTypeValue: row.item_type_value,
    };
  });
}
