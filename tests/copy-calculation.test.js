const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

function wizard(selection) {
    let definition;
    const actions = [];
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../src/js/lazy/controller/CopyCalculation.js'), 'utf8'), {
        Ext: {
            define: (_, value) => { definition = value; },
            isEmpty: value => value == null || value === '',
            getApplication: () => ({ removeView: () => actions.push('close'), showStage() {} }),
            util: { Format: { date: () => '17.12 13:15' } }
        },
        fetch: async (url, options) => {
            actions.push([url, options.method, JSON.parse(options.body).jobid]);
            return { json: async () => ({ success: true }) };
        },
        console: { log() {} }
    });
    const target = {
        getSelection: () => selection,
        markInvalid: () => actions.push('invalid'),
        focus: () => actions.push('focus')
    };
    const view = {
        getLayout: () => ({ activeItem: { itemId: 'copy-options' } }),
        getCallerView: () => ({ getItemId: () => 'list', getStore: () => ({ reload: () => actions.push('reload') }) }),
        getViewModel: () => ({ get: () => ({ id: 21, document_name: 'Original', positions: [] }) }),
        down: selector => selector === '#combobox_view_copy_job_dd_id' ? target : { setDisabled() {} },
        isVisible: () => true
    };
    const scope = {
        ...definition,
        getView: () => view,
        getCardIndex: () => 1,
        next: index => actions.push(index)
    };
    return { scope, actions };
}

test('Weiter without a selected target stays on the options card without copying', async () => {
    const { scope, actions } = wizard(null);
    await scope.doCardNavigation(1);
    assert.deepEqual(actions, ['invalid', 'focus']);
});

test('Zurück never copies even when a target is selected', async () => {
    const { scope, actions } = wizard({ get: () => 99 });
    await scope.doCardNavigation(-1);
    assert.deepEqual(actions, [0]);
});

test('Weiter copies to the selected target, closes the wizard and reloads the calling list', async () => {
    const { scope, actions } = wizard({ get: () => 99 });
    await scope.doCardNavigation(1);
    assert.deepEqual(actions, [2, ['./report/calculation/-1', 'PUT', 99], 'close', 'reload']);
});
