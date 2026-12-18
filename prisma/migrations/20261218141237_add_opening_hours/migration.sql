-- AlterTable
ALTER TABLE "Barbershop" ADD COLUMN     "slotDuration" INTEGER NOT NULL DEFAULT 30;

-- CreateTable
CREATE TABLE "OpeningHours" (
    "id" TEXT NOT NULL,
    "barbershopId" TEXT NOT NULL,
    "weekday" INTEGER NOT NULL,
    "opensAt" INTEGER NOT NULL,
    "closesAt" INTEGER NOT NULL,

    CONSTRAINT "OpeningHours_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "OpeningHours_barbershopId_weekday_key" ON "OpeningHours"("barbershopId", "weekday");

-- AddForeignKey
ALTER TABLE "OpeningHours" ADD CONSTRAINT "OpeningHours_barbershopId_fkey" FOREIGN KEY ("barbershopId") REFERENCES "Barbershop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Regras que o Prisma não modela
ALTER TABLE "Barbershop" ADD CONSTRAINT "Barbershop_slotDuration_check" CHECK ("slotDuration" BETWEEN 5 AND 240);
ALTER TABLE "OpeningHours" ADD CONSTRAINT "OpeningHours_weekday_check" CHECK ("weekday" BETWEEN 0 AND 6);
ALTER TABLE "OpeningHours" ADD CONSTRAINT "OpeningHours_range_check" CHECK ("opensAt" >= 0 AND "closesAt" <= 1440 AND "opensAt" < "closesAt");

-- Barbearias existentes: segunda a sexta das 08:00 às 18:00, sábado das 08:00 às 14:00
INSERT INTO "OpeningHours" ("id", "barbershopId", "weekday", "opensAt", "closesAt")
SELECT gen_random_uuid()::text, b."id", d.weekday, 480, CASE WHEN d.weekday = 6 THEN 840 ELSE 1080 END
FROM "Barbershop" b
CROSS JOIN generate_series(1, 6) AS d(weekday);
