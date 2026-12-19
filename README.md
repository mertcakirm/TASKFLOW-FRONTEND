# TaskFlow arayüzü

Next.js arayüzü. Backend sözleşmesi [FRONTEND.md](FRONTEND.md) dosyasındadır.

```bash
npm install
npm run dev        # http://localhost:5173 (API 3000 portunda çalışmalı)
npm run build && npm start
npm test && npm run typecheck
```

API adresi farklıysa `.env.example` dosyasını `.env.local` olarak kopyalayıp `NEXT_PUBLIC_API_URL` değerini değiştirin; değer derleme sırasında koda gömülür.

| Yer                                | İçerik                                                        |
| ---------------------------------- | ------------------------------------------------------------- |
| `src/lib/api.ts`                   | İstekler, oturum, token yenileme, hatalar                     |
| `src/lib/queries.ts`               | Önbellekli okuma (`useApi`, `useList`) ve yazma (`useSend`)   |
| `src/components/providers.tsx`     | Önbellek süreleri                                             |
| `src/lib/i18n.ts`                  | Türkçe ve İngilizce metinler; eksik çeviri tip hatası verir   |
| `src/app/globals.css`              | Açık ve koyu tema renkleri                                    |
