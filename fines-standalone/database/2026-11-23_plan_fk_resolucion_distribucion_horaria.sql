-- plan.resolucion y plan.distribucion_horaria siguen siendo anulables.
-- Reverso:
-- ALTER TABLE `plan`
--   DROP FOREIGN KEY `plan_resolucion_FK`,
--   DROP FOREIGN KEY `plan_distribucion_horaria_FK`,
--   DROP INDEX `plan_resolucion_FK`,
--   DROP INDEX `plan_distribucion_horaria_FK`;

ALTER TABLE `plan`
  ADD INDEX `plan_resolucion_FK` (`resolucion`),
  ADD INDEX `plan_distribucion_horaria_FK` (`distribucion_horaria`),
  ADD CONSTRAINT `plan_resolucion_FK`
    FOREIGN KEY (`resolucion`) REFERENCES `resolucion` (`id`),
  ADD CONSTRAINT `plan_distribucion_horaria_FK`
    FOREIGN KEY (`distribucion_horaria`) REFERENCES `distribucion_horaria` (`id`);
