@extends('paiement.layout')
@section('titre', 'Paiement')
@section('contenu')
  @if ($paiement->statut === 'reussi')
    <h1>Paiement confirmé ✓</h1>
    <p class="muted">Merci ! {{ number_format($paiement->montant, 0, ',', ' ') }} FCFA ont bien été reçus.</p>
  @elseif ($paiement->statut === 'echoue')
    <h1>Paiement non abouti</h1>
    <p class="muted">Aucun montant n'a été débité. Vous pouvez réessayer depuis l'application.</p>
  @else
    <h1>Paiement en cours de vérification…</h1>
    <p class="muted">Votre opérateur n'a pas encore confirmé. L'application se mettra à jour automatiquement.</p>
  @endif
  <a class="btn olive" href="{{ $retourApp }}">Retourner dans l'application</a>
  <script>setTimeout(function(){ location.href = @json($retourApp); }, 1500);</script>
@endsection
