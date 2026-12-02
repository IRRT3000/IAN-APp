import React, { useEffect, useState } from 'react';
import { Appearance, Platform } from 'react-native';
import { registerRootComponent } from 'expo';
import { TOKENS, aplicarTema } from './src/theme/tokens';
import { leerPreferenciaTema, resolverTema } from './src/services/preferenciaTema';

// Spec 252 (CA-4): el tema se aplica antes de cargar App, porque cada pantalla crea sus estilos al cargarse.
function Arranque() {
  const [App, setApp] = useState(null);
  const [fallo, setFallo] = useState(null);
  useEffect(() => {
    let activo = true;
    leerPreferenciaTema()
      .catch(() => 'sistema')
      .then((preferencia) => {
        aplicarTema(resolverTema(preferencia, Appearance.getColorScheme()));
        if (Platform.OS === 'web' && typeof document !== 'undefined') {
          document.body.style.backgroundColor = TOKENS.colors.canvas; // CA-6
        }
        const Cargada = require('./App').default;
        if (activo) setApp(() => Cargada);
      })
      .catch((error) => {
        if (activo) setFallo(error); // un fallo al cargar App sigue viéndose como antes
      });
    return () => {
      activo = false;
    };
  }, []);
  if (fallo) throw fallo;
  return App ? <App /> : null;
}

// registerRootComponent calls AppRegistry.registerComponent('main', () => Arranque);
registerRootComponent(Arranque);
