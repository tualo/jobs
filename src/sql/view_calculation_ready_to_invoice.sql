CREATE or replace VIEW `view_calculation_ready_to_invoice` AS
select
     `j`.`id` AS `id`,
    `j`.`job_number` AS `job_number`,
    `j`.`job_name` AS `job_name`,
    `h`.`zeitraum_bis` AS `delivery_date`,
    `p`.`rechnung_title` AS `rechnung_title`
from
    (
        (
            `blg_pos_calculation` `p`
            join `blg_hdr_calculation` `h` on(
                `p`.`beleg` = `h`.`id`
                and `p`.`use_in_offer` = 1
                and `p`.`zid` is null
                and `p`.`rechnung_title` <> ''
            )
        )
        join `tualo_job` `j` on(`h`.`jobid` = `j`.`id`)
    )
where
    1
group by `j`.`id` ,
`p`.`rechnung_title`