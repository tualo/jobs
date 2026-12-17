
Ext.define('Tualo.grid.column.ReleaseAngebot', {
    extend: 'Ext.grid.column.Widget',
    alias: 'widget.tualo_job_release_angebot_column',
    requires: ['Tualo.GlyphTool'],

    widget: {
        xtype: 'glyphtool',
        // Ext JS must not copy the column value into the glyph tool's HTML.
        defaultBindProperty: null,
        glyphPrefix: 'fa-regular fa-',
        glyph: 'circle',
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
    onWidgetAttach: function (column, tool, record) {
        const viewModel = tool.getViewModel();
        const updateGlyph = signature => {
            console.log('Record updateGlyph:', signature);

            const released = signature === true || signature === 1 || signature === '1';
            viewModel.set('glyph', released ? 'circle-check' : 'circle');
        };
        console.log('Record attached:', record);

        viewModel.set('record', record);
        updateGlyph(record.get('release_signature'));
        if (!tool.releaseSignatureBinding) {
            tool.releaseSignatureBinding = viewModel.bind('{record.release_signature}', updateGlyph);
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