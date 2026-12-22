<?php

use Illuminate\Support\Facades\Schedule;

// Repas des abonnements : créés chaque matin pour la livraison du soir
Schedule::command('abonnements:generer-repas')->dailyAt('08:00')->timezone('Africa/Dakar')->withoutOverlapping();
