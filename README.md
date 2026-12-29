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
| iPhone e iPad | Abra o Pulso Web no Safari. Em **Compartilhar**, escolha **Adicionar à Tela de Início** para criar um atalho. |

No navegador, cole o link, escolha 128, 192 ou 320 kbps e toque em **Converter e baixar MP3**. Se o navegador pedir, confirme o download. No iPhone, também é possível usar **Baixar MP3** ou **Salvar em Arquivos**, quando disponível.

O Pulso aceita links diretos de arquivos autorizados de até 100 MB. Para um link do YouTube, procura o identificador na biblioteca local e na lista de fontes cadastradas. O Pulso Web não extrai áudio do YouTube. Se não houver uma fonte disponível, escolha o arquivo original ou use o link direto fornecido pelo criador.

### Teste com um vídeo cadastrado

[Abrir o exemplo no Pulso Web](https://soudevsouza-boop.github.io/pulso-mp3-web/?exemplo=video#ferramentas) ou colar o link do [voo do Ingenuity em Marte](https://youtu.be/y5niGi4k9vQ). A gravação vem do [WAV publicado pela NASA](https://science.nasa.gov/resource/listen-to-nasas-ingenuity-mars-helicopter-in-flight-2/), com 27,5 MB. Áudio de NASA/JPL-Caltech/LANL/CNES/CNRS/ISAE-Supaéro.

Para incluir outro vídeo, adicione uma entrada em `videoSources` no arquivo `index.html` seguindo o exemplo existente. Use somente fontes públicas autorizadas para download e conversão, com os créditos correspondentes. O endereço HTTPS deve entregar a mídia diretamente e permitir leitura pelo navegador. Os endereços cadastrados são públicos. Nunca inclua links privados ou credenciais.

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
