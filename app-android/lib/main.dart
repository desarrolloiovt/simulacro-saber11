import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:google_mobile_ads/google_mobile_ads.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:webview_flutter/webview_flutter.dart';

/// Simulacro Saber 11
/// Versión para estudiantes: solo el simulacro, con el banco y las imágenes
/// dentro del APK. Funciona sin conexión.
///
/// Actualizaciones: al abrir (y al volver a primer plano) se consulta la última
/// versión publicada en el repositorio. Si hay una más nueva, la app **deja de
/// funcionar** y ofrece actualizarla; sin internet no se bloquea, porque la app
/// está hecha para usarse sin conexión.

/// Versión de ESTA compilación. Tiene que coincidir con `version:` del pubspec.
const String kVersion = '1.28.0';

/// Dónde se publican las versiones (repositorio público de GitHub).
const String kRepo = 'desarrolloiovt/simulacro-saber11';

/// AdMob (cuenta iovalenciat@gmail.com): app «Simulacro Saber 11» y su unidad
/// recompensada, la que recupera 1 energía cuando el estudiante se queda en 0.
/// Los anuncios se piden siempre NO personalizados: la app la usan menores.
const String kAdMobAppId = 'ca-app-pub-6530488241169693~3696995289';
const String kUnidadRecompensada = 'ca-app-pub-6530488241169693/8430447217';

/// Datos de la última versión publicada.
class VersionPublicada {
  final String version;
  final String urlApk;
  final String urlNotas;
  const VersionPublicada(this.version, this.urlApk, this.urlNotas);
}

/// true si [publicada] es más nueva que [actual] (comparación 1.2.3).
bool esMasNueva(String publicada, String actual) {
  List<int> partes(String v) => v
      .split('.')
      .map((p) => int.tryParse(p.replaceAll(RegExp(r'[^0-9]'), '')) ?? 0)
      .toList();
  final a = partes(publicada);
  final b = partes(actual);
  final largo = a.length > b.length ? a.length : b.length;
  for (var i = 0; i < largo; i++) {
    final x = i < a.length ? a[i] : 0;
    final y = i < b.length ? b[i] : 0;
    if (x != y) return x > y;
  }
  return false;
}

/// Consulta la última versión publicada. Devuelve null si no hay conexión, si
/// la respuesta no sirve o si ya estamos al día.
Future<VersionPublicada?> buscarVersion() async {
  final cliente = HttpClient()..connectionTimeout = const Duration(seconds: 6);
  try {
    final req = await cliente.getUrl(
      Uri.parse('https://api.github.com/repos/$kRepo/releases/latest'),
    );
    req.headers.set('Accept', 'application/vnd.github+json');
    req.headers.set('User-Agent', 'SimulacroSaber11/$kVersion');
    final resp = await req.close().timeout(const Duration(seconds: 8));
    if (resp.statusCode != 200) return null;
    final cuerpo = await resp.transform(utf8.decoder).join();
    final datos = jsonDecode(cuerpo) as Map<String, dynamic>;
    final etiqueta =
        (datos['tag_name'] ?? '').toString().replaceAll('v', '').trim();
    final notas = (datos['html_url'] ?? '').toString();
    var apk = notas;
    for (final a in (datos['assets'] as List<dynamic>? ?? const [])) {
      final nombre = (a['name'] ?? '').toString();
      if (nombre.toLowerCase().endsWith('.apk')) {
        apk = (a['browser_download_url'] ?? notas).toString();
        break;
      }
    }
    if (etiqueta.isEmpty || !esMasNueva(etiqueta, kVersion)) return null;
    return VersionPublicada(etiqueta, apk, notas);
  } catch (_) {
    return null; // sin internet: la app sigue funcionando con normalidad
  } finally {
    cliente.close(force: true);
  }
}

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  prepararAnuncios();
  runApp(const SimulacroApp());
}

/// Consentimiento (UMP) e inicio del SDK de anuncios.
/// Si el usuario no da consentimiento o el formulario falla, la app sigue
/// funcionando igual: solo no se sirven anuncios.
Future<void> prepararAnuncios() async {
  final ConsentInformation consentimiento = ConsentInformation.instance;
  Future<void> iniciar() async {
    if (await consentimiento.canRequestAds()) {
      await MobileAds.instance.initialize();
    }
  }

  consentimiento.requestConsentInfoUpdate(
    ConsentRequestParameters(),
    () async {
      try {
        await ConsentForm.loadAndShowConsentFormIfRequired((FormError? _) {});
      } catch (_) {/* sin formulario se sigue sin anuncios personalizados */}
      await iniciar();
    },
    (FormError error) async {
      await iniciar();
    },
  );
}

class SimulacroApp extends StatelessWidget {
  const SimulacroApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Simulacro Saber 11',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        colorSchemeSeed: const Color(0xFF0B5C8A),
      ),
      home: const SimulacroView(),
    );
  }
}

class SimulacroView extends StatefulWidget {
  const SimulacroView({super.key});

  @override
  State<SimulacroView> createState() => _SimulacroViewState();
}

class _SimulacroViewState extends State<SimulacroView>
    with WidgetsBindingObserver {
  late final WebViewController _web;
  bool _cargando = true;
  VersionPublicada? _pendiente; // si no es null, la app queda bloqueada
  bool _comprobando = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _web = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setBackgroundColor(const Color(0xFFF4F7FA))
      ..addJavaScriptChannel('AppSaber11', onMessageReceived: (mensaje) {
        if (mensaje.message == 'actualizar') _comprobar(manual: true);
        if (mensaje.message == 'anuncio') _anuncioRecompensa();
      })
      ..setNavigationDelegate(NavigationDelegate(
        onPageFinished: (_) {
          if (mounted) setState(() => _cargando = false);
        },
        onWebResourceError: (_) {
          if (mounted) setState(() => _cargando = false);
        },
      ))
      ..loadFlutterAsset('assets/web/index.html');
    _comprobar();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState estado) {
    // Al volver a la app se revisa otra vez, por si salió una versión nueva.
    if (estado == AppLifecycleState.resumed) _comprobar();
  }

  Future<void> _comprobar({bool manual = false}) async {
    if (_comprobando) return;
    _comprobando = true;
    final nueva = await buscarVersion();
    _comprobando = false;
    if (!mounted) return;
    if (nueva != null) {
      setState(() => _pendiente = nueva); // bloquea la app
      return;
    }
    if (manual) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Ya tienes la última versión ($kVersion).'),
          behavior: SnackBarBehavior.floating,
        ),
      );
    }
  }

  bool _anuncioEnCurso = false;

  /// Anuncio con recompensa (AdMob) para recuperar 1 energía.
  /// Al terminar se responde a la página con Saber11AlTerminarAnuncio(true) y
  /// el estudiante suma la energía; si no se completa o no hay anuncio, false
  /// y la app le ofrece practicar sin puntos.
  Future<void> _anuncioRecompensa() async {
    if (_anuncioEnCurso) return;
    _anuncioEnCurso = true;
    await RewardedAd.load(
      adUnitId: kUnidadRecompensada,
      request: const AdRequest(nonPersonalizedAds: true),
      rewardedAdLoadCallback: RewardedAdLoadCallback(
        onAdLoaded: (RewardedAd anuncio) {
          _anuncioEnCurso = false;
          var premio = false;
          anuncio.fullScreenContentCallback = FullScreenContentCallback(
            onAdDismissedFullScreenContent: (RewardedAd a) {
              a.dispose();
              _responderAnuncio(premio);
            },
            onAdFailedToShowFullScreenContent: (RewardedAd a, AdError e) {
              a.dispose();
              _responderAnuncio(false);
            },
          );
          anuncio.show(onUserEarnedReward: (AdWithoutView _, RewardItem r) {
            premio = true;
          });
        },
        onAdFailedToLoad: (LoadAdError error) {
          _anuncioEnCurso = false;
          _responderAnuncio(false);
          if (mounted) {
            ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(
                content: Text('No hay anuncios disponibles en este momento.'),
                behavior: SnackBarBehavior.floating,
              ),
            );
          }
        },
      ),
    );
  }

  Future<void> _responderAnuncio(bool visto) async {
    try {
      await _web.runJavaScript(
          'window.Saber11AlTerminarAnuncio && window.Saber11AlTerminarAnuncio($visto);');
    } catch (_) {/* si la página ya cambió, no pasa nada */}
  }

  Future<void> _abrir(String url) async {
    final uri = Uri.parse(url);
    if (!await launchUrl(uri, mode: LaunchMode.externalApplication)) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('No se pudo abrir el enlace: $url')),
        );
      }
    }
  }

  /// Pantalla que sustituye a la app cuando hay una versión más nueva.
  Widget _bloqueo(VersionPublicada v) {
    return Scaffold(
      backgroundColor: const Color(0xFFF4F7FA),
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 520),
              child: Card(
                elevation: 0,
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      const Icon(Icons.system_update, size: 64),
                      const SizedBox(height: 16),
                      const Text(
                        'Hay que actualizar la app',
                        textAlign: TextAlign.center,
                        style: TextStyle(
                            fontSize: 22, fontWeight: FontWeight.bold),
                      ),
                      const SizedBox(height: 12),
                      Text(
                        'Esta versión ($kVersion) ya no funciona. '
                        'La versión nueva es la ${v.version}. '
                        'Actualiza para seguir practicando.',
                        textAlign: TextAlign.center,
                        style: const TextStyle(fontSize: 15, height: 1.4),
                      ),
                      const SizedBox(height: 20),
                      FilledButton.icon(
                        onPressed: () => _abrir(v.urlApk),
                        icon: const Icon(Icons.download),
                        label: const Text('Descargar la actualización'),
                      ),
                      const SizedBox(height: 10),
                      OutlinedButton(
                        onPressed: () => _abrir(v.urlNotas),
                        child: const Text('Ver detalles de la versión'),
                      ),
                      const SizedBox(height: 6),
                      TextButton(
                        onPressed: () => _comprobar(manual: true),
                        child: const Text('Ya la instalé: volver a comprobar'),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Future<bool> _atras() async {
    if (await _web.canGoBack()) {
      await _web.goBack();
      return false;
    }
    return true;
  }

  @override
  Widget build(BuildContext context) {
    final pendiente = _pendiente;
    if (pendiente != null) return _bloqueo(pendiente);

    final ancho = MediaQuery.of(context).size.width;
    final cuerpo = WebViewWidget(controller: _web);
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, result) async {
        if (didPop) return;
        if (await _atras() && mounted) Navigator.of(context).maybePop();
      },
      child: Scaffold(
        body: SafeArea(
          child: Stack(
            children: [
              Center(
                child: ancho > 900
                    ? ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: 860),
                        child: cuerpo,
                      )
                    : cuerpo,
              ),
              if (_cargando)
                const Positioned(
                  top: 0,
                  left: 0,
                  right: 0,
                  child: LinearProgressIndicator(minHeight: 3),
                ),
            ],
          ),
        ),
      ),
    );
  }
}
