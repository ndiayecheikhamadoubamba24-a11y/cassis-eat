<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>@yield('titre') — Cassis Eats</title>
<style>
  body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#3C4A24;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#2E3A1B}
  .carte{background:#fff;border-radius:22px;padding:28px 24px;width:min(92vw,380px);box-shadow:0 10px 30px #0004;text-align:center}
  .logo{width:120px;margin:0 auto 8px;display:block}
  h1{font-size:20px;margin:6px 0}.muted{color:#66705A;font-size:14px;line-height:1.45}
  .montant{font-size:32px;font-weight:800;color:#566A35;margin:14px 0 4px}
  .badge{display:inline-block;background:#F3F5EC;color:#566A35;border-radius:8px;padding:4px 10px;font-size:12px;font-weight:700}
  .btn{display:block;width:100%;box-sizing:border-box;border:0;border-radius:14px;padding:14px;font-size:16px;font-weight:700;margin-top:12px;cursor:pointer;text-decoration:none}
  .orange{background:#EC781E;color:#fff}.olive{background:#566A35;color:#fff}.ghost{background:#F3F5EC;color:#566A35}
  .test{margin-top:16px;font-size:12px;color:#C9610F;background:#FFF4EA;border-radius:10px;padding:8px}
</style>
</head>
<body><div class="carte">
  <img class="logo" src="data:image/png;base64,{{ base64_encode(file_get_contents(resource_path('views/paiement/logo.png'))) }}" alt="Cassis Eats">
  @yield('contenu')
</div></body>
</html>
