<a href="https://soudevsouza-boop.github.io/pulso-mp3-web/"><img align="right" width="30%" src="assets/pulso-headphones.webp" alt="Fones pretos entre ondas verdes do Pulso MP3"></a>

# Pulso MP3 · 2.0 GOLD

Converta suas gravações em MP3, organize a biblioteca e dê play no mesmo lugar. O processamento acontece no seu dispositivo.

**[Abrir o Pulso Web](https://soudevsouza-boop.github.io/pulso-mp3-web/#ferramentas)** · **[Baixar o app](https://soudevsouza-boop.github.io/pulso-mp3-web/#downloads)** · [Dúvidas](https://soudevsouza-boop.github.io/pulso-mp3-web/#duvidas)

<br clear="right">

## Escolha onde ouvir

| Plataforma | Como começar |
| --- | --- |
| Windows 10 ou 11 de 64 bits | Extraia a pasta completa do ZIP e abra `Pulso.exe`. |
| Android 10 ou superior em ARM | Abra o APK no aparelho. Para atualizar, mantenha a versão anterior instalada. |
| iPhone e iPad | **Aplicativo em breve.** Enquanto isso, use o Pulso Web no navegador. |

## Usar o Pulso Web

- **Conversão** — Selecione um arquivo de áudio ou vídeo do dispositivo, escolha 128, 192 ou 320 kbps e toque em **Converter para MP3**. Use **Baixar MP3** para guardar uma cópia.
- **Biblioteca** — Adicione músicas, ouça suas conversões e organize as favoritas.

A conversão acontece no dispositivo. O arquivo selecionado não é enviado a um servidor.

A biblioteca fica no navegador e no endereço em que foi criada. Se você já usava o [outro endereço oficial](https://pulso-mp3.flowingspool256.chatgpt.site/), suas faixas continuam lá. Salve uma cópia dos MP3 antes de limpar os dados do navegador.

## Downloads e verificação

A página reúne a edição GOLD, a RC6 e a 1.9. O navegador confere a soma SHA-256 de cada parte e do arquivo completo antes de salvar. Em **Downloads**, abra **Conferir integridade dos downloads** para consultar os valores.

O executável do Windows está sem assinatura comercial. O APK usa a assinatura de teste da RC6. A validação em aparelhos físicos segue pendente.

## Executar o site localmente

Na raiz deste repositório, inicie um servidor com Python 3.

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Abra [localhost na porta 8080](http://127.0.0.1:8080/). Os arquivos de distribuição ficam em `install/`. A publicação no GitHub Pages usa a raiz da branch `main`.

O conversor usa [lamejs](web/LAME-LICENSE.txt). Consulte as licenças [LGPL](web/LGPL.txt), [GPL](web/GPL.txt), [DM Sans](assets/OFL.txt) e [QR Code](web/QR-LICENSE.txt).

Desenvolvido por [DEVSOUZA](https://github.com/soudevsouza-boop).
