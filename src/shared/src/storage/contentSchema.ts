type Column = "text" | "integer" | "nullableText" | "nullableInteger";

interface ContentStore {
  key: string;
  columns: Record<string, Column>;
  indexes: readonly (readonly string[])[];
}

/** Common local indexes. The platform adapter owns the physical layout and upgrade history. */
export const contentSchema = {
  topics: {
    key: "id",
    columns: { id: "text", userId: "text", parentId: "nullableText", deletedAt: "nullableInteger" },
    indexes: [["userId"], ["parentId"], ["userId", "deletedAt"]],
  },
  items: {
    key: "id",
    columns: {
      id: "text", userId: "text", topicId: "nullableText", groupId: "nullableText", type: "text",
      deletedAt: "nullableInteger", updatedAt: "integer",
    },
    indexes: [["userId"], ["topicId"], ["groupId"], ["userId", "type"], ["userId", "deletedAt"], ["updatedAt"]],
  },
} as const satisfies Record<string, ContentStore>;
