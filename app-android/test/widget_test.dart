// Pruebas de la app. La parte de interfaz es un WebView con el banco dentro;
// lo que se puede probar sin emulador es la lógica de versiones.
import 'package:flutter_test/flutter_test.dart';
import 'package:saber11_simulacro/main.dart';

void main() {
  test('esMasNueva compara versiones 1.2.3', () {
    expect(esMasNueva('1.27.0', '1.26.0'), isTrue);
    expect(esMasNueva('1.10.0', '1.9.0'), isTrue);
    expect(esMasNueva('1.26.0', '1.27.0'), isFalse);
    expect(esMasNueva('1.27.0', '1.27.0'), isFalse);
    expect(esMasNueva('2.0.0', '1.99.99'), isTrue);
  });

  test('la versión de la app coincide con el formato esperado', () {
    expect(RegExp(r'^\d+\.\d+\.\d+$').hasMatch(kVersion), isTrue);
  });
}
