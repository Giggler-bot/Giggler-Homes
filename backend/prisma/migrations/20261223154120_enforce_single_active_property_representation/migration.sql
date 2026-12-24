CREATE UNIQUE INDEX "PropertyRepresentation_one_active_per_property_key"
ON "PropertyRepresentation" ("propertyId")
WHERE "status" = 'ACTIVE';