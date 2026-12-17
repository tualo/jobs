insert into extjs_base_types (
    id,
    classname,
    baseclass,
    xtype_long_classic,
    name,
    vendor,
    iscolumn
) values (
    'Tualo.grid.column.ReleaseAngebot (widget.tualo_job_release_angebot_column)',
    'Tualo.grid.column.ReleaseAngebot',
    'Ext.grid.column.Widget',
    'widget.tualo_job_release_angebot_column',
    'Tualo.grid.column.ReleaseAngebot',
    'tualo solutions GmbH',
    1
) on duplicate key update
    classname = values(classname),
    baseclass = values(baseclass),
    xtype_long_classic = values(xtype_long_classic),
    name = values(name),
    iscolumn = values(iscolumn);
