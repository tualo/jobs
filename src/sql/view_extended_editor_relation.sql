delimiter ;


create or replace view view_extended_editor_relation_rechnung as 
select
    concat(`adressen`.`kundennummer`, '|', 0) AS `id`,
    `adressen`.`kundennummer` AS `referencenr`,
    0 AS `costcenter`,
    `adressen`.`kundennummer` AS `display`,
    concat(
        ifnull(`adressen`.`name`, ''),
        char(10),
        ifnull(`adressen`.`strasse`, ''),
        char(10),
        ifnull(`adressen`.`plz`, ''),
        ' ',
        ifnull(`adressen`.`ort`, '')
    ) AS `address`
from
    `adressen_anschriften` `adressen`
    where typ<>'headquarter'

    ;

create or replace view view_extended_editor_relation_angebot as 
select
    concat(`adressen`.`kundennummer`, '|', 0) AS `id`,
    `adressen`.`kundennummer` AS `referencenr`,
    0 AS `costcenter`,
    `adressen`.`kundennummer` AS `display`,
    concat(
        ifnull(`adressen`.`name`, ''),
        char(10),
        ifnull(`adressen`.`strasse`, ''),
        char(10),
        ifnull(`adressen`.`plz`, ''),
        ' ',
        ifnull(`adressen`.`ort`, '')
    ) AS `address`
from
    `adressen_anschriften` `adressen`
    where typ<>'headquarter'
    ;

create or replace view view_extended_editor_relation_auftrag as 
select
    concat(`adressen`.`kundennummer`, '|', 0) AS `id`,
    `adressen`.`kundennummer` AS `referencenr`,
    0 AS `costcenter`,
    `adressen`.`kundennummer` AS `display`,
    concat(
        ifnull(`adressen`.`name`, ''),
        char(10),
        ifnull(`adressen`.`strasse`, ''),
        char(10),
        ifnull(`adressen`.`plz`, ''),
        ' ',
        ifnull(`adressen`.`ort`, '')
    ) AS `address`
from
    `adressen_anschriften` `adressen`
    where typ<>'headquarter'
    ;

create or replace view view_extended_editor_relation_lieferschein as 
select
    concat(`adressen`.`kundennummer`, '|', 0) AS `id`,
    `adressen`.`kundennummer` AS `referencenr`,
    0 AS `costcenter`,
    `adressen`.`kundennummer` AS `display`,
    concat(
        ifnull(`adressen`.`name`, ''),
        char(10),
        ifnull(`adressen`.`strasse`, ''),
        char(10),
        ifnull(`adressen`.`plz`, ''),
        ' ',
        ifnull(`adressen`.`ort`, '')
    ) AS `address`
from
    `adressen_anschriften` `adressen`
    where typ<>'headquarter'
    ;

call fill_ds('view_extended_editor_relation_rechnung');
call fill_ds('view_extended_editor_relation_angebot');
call fill_ds('view_extended_editor_relation_auftrag');
call fill_ds('view_extended_editor_relation_lieferschein');

call fill_ds_column('view_extended_editor_relation_rechnung');
call fill_ds_column('view_extended_editor_relation_angebot');
call fill_ds_column('view_extended_editor_relation_auftrag');
call fill_ds_column('view_extended_editor_relation_lieferschein');

