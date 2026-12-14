import bcrypt from "bcryptjs";
import { sql } from "drizzle-orm";
import { db, pool } from "./index.js";
import { batches, categories, products, stockMovements, users } from "./schema.js";

function daysFromNow(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toLocaleDateString("en-CA")
}

async function seed() {
  await db.transaction(async (tx) => {
    await tx.execute(
      sql`truncate table stock_movements, sale_items, sales, batches, products, categories, users restart identity cascade`,
    );

    const passwordHash = await bcrypt.hash("lotwise123", 10);

    const [owner] = await tx
      .insert(users)
      .values([
        { email: "owner@lasemilla.test", passwordHash, role: "owner" },
        { email: "employee@lasemilla.test", passwordHash, role: "employee"},
      ])
      .returning();

      const [nuts, seeds, flours, supplements] = await tx
        .insert(categories)
        .values([{name: "Nuts"}, {name: "Seeds"}, {name: "Flours"}, {name: "Supplements"}])
        .returning();

      const [almonds, walnuts, chia, oatFlour, whey] = await tx
        .insert(products)
        .values([
          { categoryId: nuts.id, name: "Almonds", unit: "g", priceCents: 1855500, minStock: 2000 },
          { categoryId: nuts.id, name: "Walnuts", unit: "g", priceCents: 2200000, minStock: 1000 },
          { categoryId: seeds.id, name: "Chia seeds", unit: "g", priceCents: 950000, minStock: 1000 },
          { categoryId: flours.id, name: "Oat flour", unit: "g", priceCents: 480000, minStock: 3000 },
          { categoryId: supplements.id, name: "Whey protein 1 kg", unit: "unit", priceCents: 4500000, minStock: 3 },
        ])
        .returning();

            const createdBatches = await tx
      .insert(batches)
      .values([
        { productId: almonds.id, totalCostCents: 3000000, expiresOn: daysFromNow(10), receivedBy: owner.id },
        { productId: almonds.id, totalCostCents: 6000000, expiresOn: daysFromNow(120), receivedBy: owner.id },
        { productId: walnuts.id, totalCostCents: 1400000, expiresOn: daysFromNow(90), receivedBy: owner.id },
        { productId: chia.id, totalCostCents: 2800000, expiresOn: daysFromNow(200), receivedBy: owner.id },
        { productId: oatFlour.id, totalCostCents: 900000, expiresOn: daysFromNow(-3), receivedBy: owner.id },
        { productId: whey.id, totalCostCents: 7000000, expiresOn: daysFromNow(365), receivedBy: owner.id },
      ])
      .returning();

    const quantities = [2000, 5000, 800, 4000, 2500, 2];

    await tx.insert(stockMovements).values(
      createdBatches.map((batch, i) => ({
        batchId: batch.id,
        type: "purchase" as const,
        quantity: quantities[i],
        createdBy: owner.id,
      })),
    );
  });

  console.log("Seed completed");
}

seed()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());