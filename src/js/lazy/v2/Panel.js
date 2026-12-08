Ext.define('Tualo.jobs.lazy.v2.Panel', {
    /*** */
    extend: 'Ext.panel.Panel',
    alias: 'widget.tualo_jobs_panel_v2',

    requires: [
        'Tualo.jobs.lazy.v2.controller.Panel',
        'Tualo.jobs.lazy.v2.models.Panel',
        'Tualo.pugBrowser.lazy.LiveView'
    ],
    layout: {
        type: 'border',
        // align: 'stretch'
    },

    config: {
        jobid: null,
        template: null,
        reportType: null,
        useTitle: null
    },
    bind: {
        title: '{title}'
    },
    applyJobid: function (jobid) {
        this.getViewModel().set('jobid', jobid);
        this.getViewModel().getStore('document_names').load();
    },
    applyTemplate: function (template) {
        this.getViewModel().set('template', template);
    },

    applyReportType: function (reportType) {
        this.getViewModel().set('reportType', reportType);
    },
    applyUseTitle: function (useTitle) {
        this.getViewModel().set('useTitle', Ext.isEmpty(useTitle) ? null : useTitle);
    },
    controller: 'tualo_jobs_panel_v2',
    viewModel: {
        type: 'tualo_jobs_panel_v2'
    },
    getWindowTitle: function () { return "Kalkulation konvertieren" },
    tools: [
    ],

    listeners: {
        boxready: 'onBoxReady'
    },

    bbar: [
        '->',
        {
            text: 'Zurück',
            handler: function () {
                Ext.History.back();
                const view = this.up('tualo_jobs_panel_v2');
                Ext.getApplication().removeView(view);
            }
        }
    ],
    items: [

        {
            xtype: 'panel',
            itemId: 'westPanel',
            flex: 2,
            split: true,
            collapsible: true,
            title: 'Kalkulationen',
            region: 'west',
            layout: {
                type: 'vbox',
                align: 'stretch'
            },
            items: [
                {
                    xtype: 'form',
                    title: null,
                    bodyPadding: 5,
                    layout: {
                        type: 'hbox',
                        align: 'stretch'
                    },
                    items: [
                        {
                            xtype: 'combobox',
                            fieldLabel: 'Filter',
                            name: 'bezeichnung',
                            displayField: 'name',
                            valueField: 'name',

                            forceSelection: true,

                            bind: {
                                store: '{document_names}',
                                value: '{document_name_filter}'
                            },
                            listeners: {
                                change: 'onChangeDocumentNameDD'
                            }
                        },
                        {
                            xtype: 'textfield',
                            fieldLabel: 'Dokument',

                            bind: {
                                value: '{document_name}'
                            },
                            listeners: {
                                change: 'onChangeDocumentName'
                            }
                        }
                    ]
                },
                {
                    flex: 1,
                    itemId: 'calculationGrid',
                    title: null,
                    scrollable: true,
                    stateful: false,
                    statefulFilters: false,
                    xtype: 'dslist_view_job_calculation_to_report',

                    bind: {
                        store: '{data}'
                    },

                    plugins: {
                        gridfilters: true,
                        cellediting: {
                            ptype: 'cellediting',
                            clicksToEdit: 1
                        }
                    },
                    selModel: {
                        type: 'tualomultirowmodel'
                    },
                    listeners: {
                        beforerender: 'onCalculationGridBeforeRender',
                        validateedit: 'onBeforeGridCellEditCommit',
                        edit: 'onGridCellEdit',
                        selectionchange: 'onSelectionchange',
                        drop: 'onDropGrid'
                    }


                },

                {
                    border: true,
                    layout: {
                        type: 'vbox',
                        // align: 'strech'
                    },
                    items: [
                        {
                            xtype: 'form',
                            layout: {
                                "type": "table",
                                "columns": "4",
                                "tableAttrs": {
                                    "style": {
                                        "width": "100%"
                                    }
                                },
                                "tdAttrs": {
                                    "style": {
                                        "alignContent": "flex-start",
                                        "paddingLeft": "8px",
                                        "paddingRight": "8px"
                                    }
                                }

                            },

                            "defaults": {
                                "labelAlign": "top",
                                // "width": "100%"

                            },
                            // height: 228,

                            items: [
                                {
                                    fieldLabel: 'Template',
                                    xtype: 'combobox_blg_config_position_templates_id',
                                    bind: {
                                        store: '{templates}',
                                        value: '{selectedTemplate}'
                                    },
                                    listeners: {
                                        change: 'updateSelectionData'
                                    }
                                }, {
                                    fieldLabel: 'Leistungsbeschreibung',
                                    xtype: 'textfield',
                                    bind: {
                                        value: '{renderedTemplate}'
                                    }
                                },
                                {

                                    fieldLabel: 'Berechnung',
                                    store: {
                                        type: 'json',
                                        fields: ['id', 'name'],
                                        data: [
                                            { "id": "sum", "name": "Summe" },
                                            { "id": "min", "name": "Minimum" },
                                            { "id": "max", "name": "Maximum" },
                                            { "id": "tmax", "name": "T.Max." },
                                            { "id": "one", "name": "Paket" },
                                            { "id": "first", "name": "erste Position" }
                                        ]
                                    },
                                    queryMode: 'local',
                                    xtype: 'combobox',
                                    displayField: 'name',
                                    valueField: 'id',
                                    bind: {
                                        value: '{selectedAggregation}'
                                    },
                                    listeners: {
                                        change: 'updateSelectionData'
                                    }
                                },
                                {
                                    fieldLabel: 'Menge',
                                    xtype: 'numberfield',
                                    editable: false,
                                    hidden: true,
                                    bind: {
                                        value: '{selectedMenge}'
                                    }
                                }
                            ]

                        },

                        {
                            xtype: 'form',
                            layout: {
                                "type": "table",
                                "columns": "3",
                                "tableAttrs": {
                                    "style": {
                                        "width": "100%"
                                    }
                                },
                                "tdAttrs": {
                                    "style": {
                                        "alignContent": "flex-start",
                                        "paddingLeft": "8px",
                                        "paddingRight": "8px"
                                    }
                                }

                            },
                            "defaults": {
                                "labelAlign": "top",
                                // labelWidth: 140,
                                //"width": "100%"

                            },

                            items: [
                                {
                                    fieldLabel: 'Zwischensummen',
                                    xtype: 'checkbox',
                                    bind: {
                                        value: '{show_subtotals}'
                                    },
                                    listeners: {
                                        change: 'onFormFieldChanged'
                                    }
                                }, {
                                    fieldLabel: 'Nettosumme',
                                    xtype: 'checkbox',
                                    bind: {
                                        value: '{show_nettotal}'
                                    },
                                    listeners: {
                                        change: 'onFormFieldChanged'
                                    }
                                }, {
                                    fieldLabel: 'Bruttosumme',
                                    xtype: 'checkbox',
                                    bind: {
                                        value: '{show_total}'
                                    },
                                    listeners: {
                                        change: 'onFormFieldChanged'
                                    }
                                },
                                {
                                    xtype: 'panel',

                                    height: 64,
                                    bind: {
                                        html: '{total_sum_html}'
                                    }
                                }
                            ]

                        }

                    ],
                    buttons: [
                        {
                            text: 'Auffrischen / Verwerfen',
                            handler: 'onReload'
                        },
                        '->',
                        {
                            bind: {
                                disabled: '{disableGrouping}',
                                text: '{groupingText}',
                            },

                            handler: 'onGrouping'
                        },
                        '-',
                        ,
                        {
                            bind: {
                                disabled: '{disableHeadline}',
                                text: '{headlineText}',
                            },

                            handler: 'onHeadline'
                        },



                        {
                            bind: {
                                disabled: '{disableSave}'
                            },
                            text: 'Speichern',
                            handler: 'onSave',
                        },
                        {
                            bind: {
                                disabled: '{disableSaveReport}',
                                text: '{saveReportButtonText}',
                                tooltip: '{saveReportButtonTooltip}'
                            },
                            handler: 'saveReport'

                        }
                    ]

                }


            ]
        },
        {
            flex: 2,
            region: 'center',
            xtype: 'panel',
            itemId: 'previewOuterFrame',
            layout: 'fit',
            dockedItems: [
                {
                    xtype: 'component',
                    dock: 'top',
                    itemId: 'canCreateReportBanner',
                    hidden: true,
                    style: {
                        padding: '3px 10px',
                        fontSize: '12px',
                        lineHeight: '18px',
                        color: '#ffffff'
                    },
                    html: ''
                }
            ],
            tbar: [
                {
                    xtype: 'button',
                    // text: 'Vorschau',
                    iconCls: 'fa-solid fa-bold',
                    handler: 'onBoldClick'
                },
                {
                    xtype: 'button',
                    // text: 'Vorschau',
                    iconCls: 'fa-solid fa-italic',
                    handler: 'onItalicClick'
                },
                {
                    xtype: 'button',
                    iconCls: 'fa-solid fa-paint-roller',
                    itemId: 'colorButton',
                    menu: []
                },
                '-',
                {
                    xtype: 'button',
                    // text: 'Vorschau',
                    iconCls: 'fa-solid fa-text-slash',
                    handler: 'onClearClick'
                },
                '->',

                /*
                {
                    xtype: 'button',
                    text: 'Layouts',
                    iconCls: 'fa-solid fa-print',
                    menu: [],
                    handler: 'onLayoutClick'
                },
                */
                {
                    xtype: 'button',
                    text: 'Templates',
                    iconCls: 'fa-solid fa-file-lines',
                    itemId: 'templateButton',
                    menu: [],
                },

                {
                    xtype: 'button',
                    text: 'Vorschau',
                    iconCls: 'fa-solid fa-print',
                    handler: 'onPrintClick'
                }
            ],
            items: [
                {
                    itemId: 'previewFrame',
                    xtype: 'tualo_pugbrowser_liveview',
                    bind: {
                        templateName: '{template}'
                    },
                    listeners: {
                        frameLoaded: 'frameLoaded',
                        frameContentChanged: 'frameContentChanged'
                    }
                }
            ]
        },




    ]
});
