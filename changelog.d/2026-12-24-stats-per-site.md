### Fixed

- **Bezoekstatistiek: één site houdt de rest niet meer tegen.** Het uurlijkse
  rapport (`deploy/vps/stats.sh`) stopte bij de eerste site waarvan de map
  niet schrijfbaar was; alle sites daarna kregen dan geen rapport. Het script
  meldt zo'n site nu, slaat haar over en gaat door.
