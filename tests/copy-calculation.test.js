const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

function wizard(selection) {
    let definition;
    const actions = [];
    const deferred = [];
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../src/js/lazy/controller/CopyCalculation.js'), 'utf8'), {
        Ext: {
            define: (_, value) => { definition = value; },
            isEmpty: value => value == null || value === '',
            History: { back: () => actions.push('back') },
            defer: (fn, delay) => deferred.push({ fn, delay }),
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
    const caller = { getItemId: () => 'list', getStore: () => ({ reload: () => actions.push('reload') }) };
    const view = {
        getLayout: () => ({ activeItem: { itemId: 'copy-options' } }),
        getCallerView: () => caller,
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
    return { scope, actions, deferred, caller };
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

test('Weiter copies to the selected target, goes back in history and reloads the calling list after a delay', async () => {
    const { scope, actions, deferred } = wizard({ get: () => 99 });
    await scope.doCardNavigation(1);
    assert.deepEqual(actions, [2, ['./report/calculation/-1', 'PUT', 99], 'back', 'close']);
    assert.equal(deferred.length, 1);
    assert.ok(deferred[0].delay > 0);
    deferred[0].fn();
    assert.equal(actions.at(-1), 'reload');
});

test('the delayed reload skips a calling list that was closed in the meantime', async () => {
    const { scope, actions, deferred, caller } = wizard({ get: () => 99 });
    await scope.doCardNavigation(1);
    caller.destroyed = true;
    deferred[0].fn();
    assert.equal(actions.at(-1), 'close');
});
