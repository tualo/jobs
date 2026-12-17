
Ext.define('Tualo.grid.column.ReleaseAngebot', {
    extend: 'Ext.grid.column.Widget',
    alias: 'widget.tualo_job_release_angebot_column',

    widget: {
        xtype: 'glyphtool',
        glyph: 'circle-check',
        darkColor: true,
        tooltip: 'Angebot freigeben',
        handler: function (event, target, owner, tool) {
            const record = tool.getWidgetRecord();
            const column = tool.getWidgetColumn();

            Ext.Msg.confirm('Angebot freigeben', 'Möchten Sie dieses Angebot freigeben?', function (button) {
                if (button === 'yes') {
                    return column.releaseAngebot(record).catch(function (error) {
                        console.error('Fehler bei der Angebotsfreigabe:', error);
                        Ext.toast({
                            title: 'Fehler',
                            html: 'Das Ergebnis der Angebotsfreigabe konnte nicht ermittelt werden.',
                            align: 't',
                            iconCls: 'fa fa-warning'
                        });
                    });
                }
            });
        }
    },
    releaseAngebot: async function (record) {

        let res = await fetch('./dsrun/setReleaseAngebot', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                list: [record.get('id')]
            })
        });
        let json = await res.json();

        if (!json.success) {
            Ext.toast({
                html: json.msg,
                title: 'Fehler',
                align: 't',
                iconCls: 'fa fa-warning'
            });
        } else {
            Ext.toast({
                title: 'Erfolg',
                html: json.msg,
                align: 't',
                iconCls: 'fa fa-check'
            });
        }
    }
});