<?php

namespace App\Support;

use App\Models\AuditLog;
use Illuminate\Database\Eloquent\Model;

class Audit
{
    public static function log(string $action, ?Model $cible = null, array $details = []): void
    {
        AuditLog::create([
            'user_id' => auth()->id(),
            'action' => $action,
            'cible_table' => $cible?->getTable(),
            'cible_id' => $cible ? (string) $cible->getKey() : null,
            'details' => $details ?: null,
            'ip_address' => request()?->ip(),
        ]);
    }
}
