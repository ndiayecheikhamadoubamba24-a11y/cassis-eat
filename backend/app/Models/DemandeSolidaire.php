<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DemandeSolidaire extends Model
{
    protected $table = 'demandes_solidaires';

    protected $attributes = ['statut' => 'en_attente', 'origine' => 'demande'];

    protected $fillable = ['detenu_id', 'signale_par', 'origine', 'motif'];

    public function detenu(): BelongsTo
    {
        return $this->belongsTo(Detenu::class);
    }
}
