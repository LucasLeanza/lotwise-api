import { sql } from "drizzle-orm";
import { boolean, check, date, index, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { table } from "node:console";
import { createDeflate } from "node:zlib";

export const users = pgTable(
  "users",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    email: text().notNull().unique(),
    passwordHash: text().notNull(),
    role: text({ enum: ["owner", "employee"] }).notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [check("users_role_check", sql`${table.role} in ('owner', 'employee')`)],
);

export const categories = pgTable("categories", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  name: text().notNull().unique(),
});

export const products = pgTable(
  "products",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    categoryId: integer().notNull().references(() => categories.id),
    name: text().notNull().unique(),
    unit: text({ enum: ["g", "unit"] }).notNull(),
    priceCents: integer().notNull(),
    minStock: integer().notNull().default(0),
    isActive: boolean().notNull().default(true),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check("products_unit_check", sql`${table.unit} in ('g', 'unit')`),
    check("products_price_check", sql`${table.priceCents} >= 0`),
    check("products_min_stock_check", sql`${table.minStock} >= 0`),
  ],
);

export const batches = pgTable(
  "batches",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    productId: integer().notNull().references(() => products.id),
    totalCostCents: integer().notNull(),
    expiresOn: date().notNull(),
    receivedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    receivedBy: integer().notNull().references(() => users.id),
  },
  (table) => [
    check("batches_cost_check", sql`${table.totalCostCents} >= 0`),
    index("batches_product_expiry_idx").on(table.productId, table.expiresOn),
  ],
);

export const sales = pgTable(
  "sales",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    soldBy: integer().notNull().references(() => users.id),
    totalCents: integer().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [check("sales_total_check", sql`${table.totalCents} >= 0`)],
);

export const saleItems = pgTable(
  "sale_items",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    saleId: integer().notNull().references(() => sales.id),
    productId: integer().notNull().references(() => products.id),
    quantity: integer().notNull(),
    unitPriceCents: integer().notNull(),
    lineTotalCents: integer().notNull(),
  },
  (table) => [
    check("sale_items_quantity_check", sql`${table.quantity} > 0`),
    check("sale_items_unit_price_check", sql`${table.unitPriceCents} >= 0`),
    check("sale_items_line_total_check", sql`${table.lineTotalCents} >= 0`),
  ],
);

export const stockMovements = pgTable(
  "stock_movements",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    batchId: integer().notNull().references(() => batches.id),
    type: text({ enum: ["purchase", "sale", "adjustment"] }).notNull(),
    quantity: integer().notNull(),
    saleItemId: integer().references(() => saleItems.id),
    reason: text(),
    createdBy: integer().notNull().references(() => users.id),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check("stock_movements_type_check", sql`${table.type} in ('purchase', 'sale', 'adjustment')`),
    check("stock_movements_quantity_check", sql`${table.quantity} <> 0`),
    check("purchase_is_positive", sql`${table.type} <> 'purchase' or ${table.quantity} > 0`),
    check("sale_is_negative", sql`${table.type} <> 'sale' or ${table.quantity} < 0`),
    check("sale_has_item", sql`(${table.type} = 'sale') = (${table.saleItemId} is not null)`),
    check("adjustment_has_reason", sql`${table.type} <> 'adjustment' or ${table.reason} is not null`),
    index("stock_movements_batch_idx").on(table.batchId),
  ],
);

