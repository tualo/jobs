<?php

namespace Tualo\Office\Jobs\Routes;

use Tualo\Office\Basic\Route as BasicRoute;
use Tualo\Office\Basic\TualoApplication as App;
use Tualo\Office\DSX\Read\AccessControl;

class AdditionalAddress extends \Tualo\Office\Basic\RouteWrapper
{
    public static function scope(): string
    {
        return 'basic';
    }
    public static function register()
    {
        BasicRoute::add('/jobs/additional-address/(?P<type>angebot|rechnung)(?:/(?P<id>[/.\w-]+))?', function ($matches) {
            App::contenttype('application/json');
            App::result('success', false);

            $recipient = $_GET['recipient'] ?? $matches['id'] ?? null;
            if (!is_string($recipient) || trim($recipient) === '') {
                App::result('msg', 'Für die Anschriftenabfrage fehlt der Empfänger.');
                return;
            }
            $db = App::get('session')->getDB();
            $table = 'view_extended_editor_relation_' . $matches['type'];
            try {
                (new AccessControl($db))->assertRead($table);
                $rows = $db->direct(
                    'select distinct address from `' . $table . '` where referencenr = {recipient} and trim(address) <> \'\' order by address',
                    ['recipient' => $recipient]
                );
                if (!is_array($rows)) {
                    throw new \RuntimeException('Abweichende Anschriften konnten nicht gelesen werden.');
                }
                App::result('addresses', array_column($rows, 'address'));
                App::result('success', true);
            } catch (\Exception $e) {
                if ($e->getCode() === 15403) {
                    App::result('msg', 'Sie haben kein Leserecht für abweichende Anschriften dieser Belegart.');
                } else {
                    App::logger('jobs')->error('Abweichende Anschriften konnten nicht geladen werden: ' . $e->getMessage(), []);
                    App::result('msg', 'Abweichende Anschriften konnten nicht geladen werden.');
                }
            }
        }, ['get'], true, [], self::scope());
    }
}
