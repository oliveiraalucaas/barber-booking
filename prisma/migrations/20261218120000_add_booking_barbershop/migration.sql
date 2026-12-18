-- AlterTable: adiciona a barbearia ao agendamento, preenchendo os registros existentes a partir do serviço
ALTER TABLE "Booking" ADD COLUMN "barbershopId" TEXT;

UPDATE "Booking" AS b
SET "barbershopId" = s."barbershopId"
FROM "BarbershopService" AS s
WHERE b."serviceId" = s."id";

ALTER TABLE "Booking" ALTER COLUMN "barbershopId" SET NOT NULL;

-- CreateIndex: impede dois agendamentos no mesmo horário na mesma barbearia
CREATE UNIQUE INDEX "Booking_barbershopId_date_key" ON "Booking"("barbershopId", "date");

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_barbershopId_fkey" FOREIGN KEY ("barbershopId") REFERENCES "Barbershop"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
