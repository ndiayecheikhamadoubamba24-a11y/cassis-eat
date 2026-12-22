@extends('paiement.layout')
@section('titre', 'Paiement de test')
@section('contenu')
  <h1>Paiement</h1>
  <p class="muted">Référence {{ $paiement->reference }}</p>
  <div class="montant">{{ number_format($paiement->montant, 0, ',', ' ') }} FCFA</div>
  <span class="badge">{{ ['wave' => 'Wave', 'orange_money' => 'Orange Money', 'free_money' => 'Free Money', 'carte' => 'Carte bancaire'][$paiement->mode_paiement] ?? $paiement->mode_paiement }}</span>
  @if ($paiement->statut === 'en_attente')
    <form method="post" action="{{ URL::temporarySignedRoute('paiement.test.valider', now()->addMinutes(30), ['reference' => $paiement->reference]) }}">
      @csrf
      <button class="btn orange" name="action" value="payer">Confirmer le paiement</button>
      <button class="btn ghost" name="action" value="refuser">Refuser</button>
    </form>
  @else
    <p class="muted">Ce paiement est déjà {{ $paiement->statut === 'reussi' ? 'confirmé' : 'refusé' }}.</p>
  @endif
  <div class="test">Mode test : aucun argent réel n'est débité. Configurez les clés Wave / PayDunya pour encaisser réellement.</div>
@endsection
