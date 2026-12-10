-- Ids de materia del ABC en disposicion.codigo_abc y disposicion.codigo_abc_2.
-- MySQL 8 no admite ADD COLUMN IF NOT EXISTS.

SET @disp_codigo_abc_existe := (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'disposicion'
      AND COLUMN_NAME = 'codigo_abc'
);
SET @disp_codigo_abc_sql := IF(
    @disp_codigo_abc_existe = 0,
    'ALTER TABLE `disposicion` ADD COLUMN `codigo_abc` varchar(6) DEFAULT NULL AFTER `horas_catedra`',
    'SELECT ''codigo_abc ya existe'''
);
PREPARE disp_codigo_abc_stmt FROM @disp_codigo_abc_sql;
EXECUTE disp_codigo_abc_stmt;
DEALLOCATE PREPARE disp_codigo_abc_stmt;

SET @disp_codigo_abc_2_existe := (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'disposicion'
      AND COLUMN_NAME = 'codigo_abc_2'
);
SET @disp_codigo_abc_2_sql := IF(
    @disp_codigo_abc_2_existe = 0,
    'ALTER TABLE `disposicion` ADD COLUMN `codigo_abc_2` varchar(6) DEFAULT NULL AFTER `codigo_abc`',
    'SELECT ''codigo_abc_2 ya existe'''
);
PREPARE disp_codigo_abc_2_stmt FROM @disp_codigo_abc_2_sql;
EXECUTE disp_codigo_abc_2_stmt;
DEALLOCATE PREPARE disp_codigo_abc_2_stmt;

UPDATE disposicion SET codigo_abc = '206350', codigo_abc_2 = '206786' WHERE id = '2023031001';
UPDATE disposicion SET codigo_abc = '206779', codigo_abc_2 = '206789' WHERE id = '2023031002';
UPDATE disposicion SET codigo_abc = '206778', codigo_abc_2 = '206788' WHERE id = '2023031003';
UPDATE disposicion SET codigo_abc = '206780', codigo_abc_2 = '206790' WHERE id = '2023031004';
UPDATE disposicion SET codigo_abc = '206781', codigo_abc_2 = '206791' WHERE id = '2023031005';
UPDATE disposicion SET codigo_abc = '206784', codigo_abc_2 = '206794' WHERE id = '202306222017';
UPDATE disposicion SET codigo_abc = '206351', codigo_abc_2 = '206787' WHERE id = '202306222018';
UPDATE disposicion SET codigo_abc = '206782', codigo_abc_2 = '206792' WHERE id = '202306222019';
UPDATE disposicion SET codigo_abc = '206785', codigo_abc_2 = '206795' WHERE id = '202306222020';
UPDATE disposicion SET codigo_abc = '206783', codigo_abc_2 = '206793' WHERE id = '202306222021';
UPDATE disposicion SET codigo_abc = '206796', codigo_abc_2 = '206807' WHERE id = '2024020901';
UPDATE disposicion SET codigo_abc = '206801', codigo_abc_2 = '206812' WHERE id = '2024020902';
UPDATE disposicion SET codigo_abc = '206798', codigo_abc_2 = '206809' WHERE id = '2024020903';
UPDATE disposicion SET codigo_abc = '206799', codigo_abc_2 = '206810' WHERE id = '2024020904';
UPDATE disposicion SET codigo_abc = '206804', codigo_abc_2 = '206815' WHERE id = '2024020905';
UPDATE disposicion SET codigo_abc = '206806', codigo_abc_2 = '206817' WHERE id = '20240812401';
UPDATE disposicion SET codigo_abc = '206797', codigo_abc_2 = '206808' WHERE id = '20240812402';
UPDATE disposicion SET codigo_abc = '206805', codigo_abc_2 = '206816' WHERE id = '20240812403';
UPDATE disposicion SET codigo_abc = '206800', codigo_abc_2 = '206811' WHERE id = '20240812404';
UPDATE disposicion SET codigo_abc = '206802', codigo_abc_2 = '206813' WHERE id = '20240812405';
UPDATE disposicion SET codigo_abc = '206803', codigo_abc_2 = '206814' WHERE id = '20240812406';
UPDATE disposicion SET codigo_abc = '206818', codigo_abc_2 = '206924' WHERE id = '202502115501';
UPDATE disposicion SET codigo_abc = '206822', codigo_abc_2 = '206928' WHERE id = '202502115502';
UPDATE disposicion SET codigo_abc = '206824', codigo_abc_2 = '206930' WHERE id = '202502115503';
UPDATE disposicion SET codigo_abc = '206821', codigo_abc_2 = '206927' WHERE id = '202502115504';
UPDATE disposicion SET codigo_abc = '206820', codigo_abc_2 = '206926' WHERE id = '202502115505';
UPDATE disposicion SET codigo_abc = '206823', codigo_abc_2 = '206929' WHERE id = '202502115506';
UPDATE disposicion SET codigo_abc = '206825', codigo_abc_2 = '206931' WHERE id = '202502115507';
UPDATE disposicion SET codigo_abc = '206819', codigo_abc_2 = '206925' WHERE id = '202502115508';
UPDATE disposicion SET codigo_abc = '206827', codigo_abc_2 = '206933' WHERE id = '202502115509';
UPDATE disposicion SET codigo_abc = '206826', codigo_abc_2 = '206932' WHERE id = '202502115510';
UPDATE disposicion SET codigo_abc = '26709', codigo_abc_2 = NULL WHERE id = '60b3abb3258d3';
UPDATE disposicion SET codigo_abc = '26693', codigo_abc_2 = NULL WHERE id = '60b3abb326376';
UPDATE disposicion SET codigo_abc = '26717', codigo_abc_2 = NULL WHERE id = '60b3abb326ded';
UPDATE disposicion SET codigo_abc = '26715', codigo_abc_2 = NULL WHERE id = '60b3abb327866';
UPDATE disposicion SET codigo_abc = '26706', codigo_abc_2 = NULL WHERE id = '60b3abb3282e2';
UPDATE disposicion SET codigo_abc = '27003', codigo_abc_2 = NULL WHERE id = '60b3abb30f652';
UPDATE disposicion SET codigo_abc = '26702', codigo_abc_2 = NULL WHERE id = '60b3abb310515';
UPDATE disposicion SET codigo_abc = '26695', codigo_abc_2 = NULL WHERE id = '60b3abb3110f8';
UPDATE disposicion SET codigo_abc = '26708', codigo_abc_2 = NULL WHERE id = '60b3abb311ba6';
UPDATE disposicion SET codigo_abc = '26698', codigo_abc_2 = NULL WHERE id = '60b3abb31265f';
UPDATE disposicion SET codigo_abc = '26694', codigo_abc_2 = NULL WHERE id = '60b3abb30bd9e';
UPDATE disposicion SET codigo_abc = '26701', codigo_abc_2 = NULL WHERE id = '60b3abb30cbb1';
UPDATE disposicion SET codigo_abc = '26718', codigo_abc_2 = NULL WHERE id = '60b3abb30d69b';
UPDATE disposicion SET codigo_abc = '26714', codigo_abc_2 = NULL WHERE id = '60b3abb30e11d';
UPDATE disposicion SET codigo_abc = '26713', codigo_abc_2 = NULL WHERE id = '60b3abb30ebd9';
UPDATE disposicion SET codigo_abc = '26719', codigo_abc_2 = NULL WHERE id = '60b3abb3130d5';
UPDATE disposicion SET codigo_abc = '26704', codigo_abc_2 = NULL WHERE id = '60b3abb313b43';
UPDATE disposicion SET codigo_abc = '27001', codigo_abc_2 = NULL WHERE id = '60b3abb314979';
UPDATE disposicion SET codigo_abc = '27002', codigo_abc_2 = NULL WHERE id = '60b3abb315454';
UPDATE disposicion SET codigo_abc = '26712', codigo_abc_2 = NULL WHERE id = '60b3abb315edd';
UPDATE disposicion SET codigo_abc = '26703', codigo_abc_2 = NULL WHERE id = '60b3abb30881c';
UPDATE disposicion SET codigo_abc = '26720', codigo_abc_2 = NULL WHERE id = '60b3abb3092d7';
UPDATE disposicion SET codigo_abc = '27004', codigo_abc_2 = NULL WHERE id = '60b3abb309d4f';
UPDATE disposicion SET codigo_abc = '26707', codigo_abc_2 = NULL WHERE id = '60b3abb30a817';
UPDATE disposicion SET codigo_abc = '26727', codigo_abc_2 = NULL WHERE id = '60b3abb30b2a3';
UPDATE disposicion SET codigo_abc = '26710', codigo_abc_2 = NULL WHERE id = '60b3abb32fd53';
UPDATE disposicion SET codigo_abc = '26697', codigo_abc_2 = NULL WHERE id = '60b3abb330847';
UPDATE disposicion SET codigo_abc = '26728', codigo_abc_2 = NULL WHERE id = '60b3abb331690';
UPDATE disposicion SET codigo_abc = '26711', codigo_abc_2 = NULL WHERE id = '60b3abb33219f';
UPDATE disposicion SET codigo_abc = '27000', codigo_abc_2 = NULL WHERE id = '60b3abb332c1b';
UPDATE disposicion SET codigo_abc = '26754', codigo_abc_2 = NULL WHERE id = '60b3abb321f33';
UPDATE disposicion SET codigo_abc = '26736', codigo_abc_2 = NULL WHERE id = '60b3abb322a26';
UPDATE disposicion SET codigo_abc = '26735', codigo_abc_2 = NULL WHERE id = '60b3abb32351c';
UPDATE disposicion SET codigo_abc = '26751', codigo_abc_2 = NULL WHERE id = '60b3abb323fb8';
UPDATE disposicion SET codigo_abc = '26731', codigo_abc_2 = NULL WHERE id = '60b3abb324de5';
UPDATE disposicion SET codigo_abc = '26746', codigo_abc_2 = NULL WHERE id = '60b3abb31e5de';
UPDATE disposicion SET codigo_abc = '26998', codigo_abc_2 = NULL WHERE id = '60b3abb31f059';
UPDATE disposicion SET codigo_abc = '26997', codigo_abc_2 = NULL WHERE id = '60b3abb31fac3';
UPDATE disposicion SET codigo_abc = '26737', codigo_abc_2 = NULL WHERE id = '60b3abb3206c3';
UPDATE disposicion SET codigo_abc = '26999', codigo_abc_2 = NULL WHERE id = '60b3abb321441';
UPDATE disposicion SET codigo_abc = '26742', codigo_abc_2 = NULL WHERE id = '60b3abb32c70f';
UPDATE disposicion SET codigo_abc = '26741', codigo_abc_2 = NULL WHERE id = '60b3abb32d30e';
UPDATE disposicion SET codigo_abc = '26738', codigo_abc_2 = NULL WHERE id = '60b3abb32ddbb';
UPDATE disposicion SET codigo_abc = '26762', codigo_abc_2 = NULL WHERE id = '60b3abb32e82c';
UPDATE disposicion SET codigo_abc = '26749', codigo_abc_2 = NULL WHERE id = '60b3abb32f29f';
UPDATE disposicion SET codigo_abc = '26763', codigo_abc_2 = NULL WHERE id = '60b3abb316ac9';
UPDATE disposicion SET codigo_abc = '26733', codigo_abc_2 = NULL WHERE id = '60b3abb317d7b';
UPDATE disposicion SET codigo_abc = '26753', codigo_abc_2 = NULL WHERE id = '60b3abb318d81';
UPDATE disposicion SET codigo_abc = '26752', codigo_abc_2 = NULL WHERE id = '60b3abb319881';
UPDATE disposicion SET codigo_abc = '26732', codigo_abc_2 = NULL WHERE id = '60b3abb31a3f9';
UPDATE disposicion SET codigo_abc = '26745', codigo_abc_2 = NULL WHERE id = '60b3abb2e7e44';
UPDATE disposicion SET codigo_abc = '26739', codigo_abc_2 = NULL WHERE id = '60b3abb2e8e79';
UPDATE disposicion SET codigo_abc = '26765', codigo_abc_2 = NULL WHERE id = '60b3abb2e9aec';
UPDATE disposicion SET codigo_abc = '26748', codigo_abc_2 = NULL WHERE id = '60b3abb2ea605';
UPDATE disposicion SET codigo_abc = '26740', codigo_abc_2 = NULL WHERE id = '60b3abb2eb087';
UPDATE disposicion SET codigo_abc = '26743', codigo_abc_2 = NULL WHERE id = '60b3abb31aeb8';
UPDATE disposicion SET codigo_abc = '26747', codigo_abc_2 = NULL WHERE id = '60b3abb31b93a';
UPDATE disposicion SET codigo_abc = '26744', codigo_abc_2 = NULL WHERE id = '60b3abb31c5bf';
UPDATE disposicion SET codigo_abc = '26764', codigo_abc_2 = NULL WHERE id = '60b3abb31d0d8';
UPDATE disposicion SET codigo_abc = '26734', codigo_abc_2 = NULL WHERE id = '60b3abb31db53';
