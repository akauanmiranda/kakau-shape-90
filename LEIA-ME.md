# Kakau Shape 90 — V1.0

Aplicativo web progressivo (PWA) do Projeto Shape Kakau 90. Funciona no navegador do Android, pode ser instalado como app e abre sem internet depois da primeira visita. Os registros ficam só no aparelho: não há servidor, anúncios nem rastreadores.

Fonte do treino: documento "Projeto Shape 90 dias" (V5 com a revisão final do Claude).

## Arquivos

Todos ficam na mesma pasta, sem subpastas, para facilitar o envio pelo celular.

| Arquivo | Para que serve |
| --- | --- |
| index.html | Página do app |
| app.css | Visual (preto, verde-limão, branco e cinza) |
| data.js | Protocolo: fases, exercícios, séries, corrida, corda, critérios |
| app.js | Funcionamento: telas, cronômetros, registros, backup |
| sw.js | Funcionamento sem internet (service worker) |
| manifest.webmanifest | Configuração de instalação |
| icon-192.png, icon-512.png, icon-maskable-512.png | Ícones |

## 1. Hospedar de graça (GitHub Pages)

Dá para fazer pelo celular, no Chrome. Leva uns 10 minutos.

1. Descompacte o ZIP no celular (app Arquivos do Android: toque no ZIP → Extrair).
2. Crie uma conta grátis em github.com, se ainda não tiver.
3. Toque em "+" → "New repository". Nome: `kakau-shape-90`. Marque **Public** (o GitHub Pages grátis exige repositório público; o código não contém nenhum dado seu). Toque em "Create repository".
4. Na página do repositório, toque em "uploading an existing file" (ou "Add file" → "Upload files"). Selecione os 9 arquivos da tabela acima de uma vez (o LEIA-ME é opcional) e toque em "Commit changes".
5. Vá em "Settings" → "Pages". Em "Branch", escolha `main` e a pasta `/ (root)`. Toque em "Save".
6. Espere 1 a 3 minutos. O endereço do app será `https://SEU-USUARIO.github.io/kakau-shape-90/`.

Alternativa pelo computador: em app.netlify.com/drop, arraste a pasta descompactada. O Netlify gera um endereço grátis.

O app precisa de endereço com `https://`. Abrir o `index.html` direto do armazenamento do celular não ativa o modo sem internet nem a instalação.

## 2. Instalar no Android

1. Abra o endereço no **Chrome**.
2. Toque no menu ⋮ → "Instalar app" (ou "Adicionar à tela inicial" → "Instalar").
3. O ícone "Shape 90" aparece na tela inicial e o app abre em tela cheia.
4. Para conferir o modo sem internet: abra o app uma vez com internet, ative o modo avião e abra de novo.

## 3. Cópia de segurança

Os registros ficam no navegador deste celular, presos a este endereço.

- **Toda semana:** Mais → "Baixar arquivo de backup". Guarde o arquivo no Google Drive ou mande por e-mail para você mesmo.
- **Se o download não funcionar:** "Copiar backup como texto" e cole num e-mail ou nota.
- **Para restaurar:** Mais → "Restaurar de arquivo" ou "Restaurar de texto colado". O app confere se o arquivo é válido e pede confirmação antes de substituir. Ele guarda internamente uma cópia dos dados anteriores.
- **Faça backup antes de:** trocar de celular, limpar os dados do Chrome, desinstalar o app ou mudar o endereço do site. Um endereço novo começa vazio: restaure o backup nele.

## 4. Atualizar o app

1. Faça um backup (por segurança).
2. Substitua os arquivos alterados no mesmo repositório (Add file → Upload files → Commit).
3. Em `sw.js`, aumente o número em `VERSAO_CACHE` (ex.: `kakau90-v1.0.1`). Em `app.js`, atualize `VERSAO`. Sem isso, o celular continua usando a versão guardada.
4. Abra o app com internet. Aparece "Nova versão disponível"; toque em "Atualizar agora".

Os registros não são apagados na atualização: ficam na mesma chave de armazenamento (`kakau90`), e o app completa campos novos sem perder os antigos. Use sempre o mesmo endereço.

## 5. Como o app aplica o protocolo

- **Fases:** nunca mudam pela data. Você só avança em Mais → Fase e critérios, depois de marcar todos os critérios e confirmar. Se a data já for de uma fase seguinte, o app avisa e continua mostrando o treino da sua fase.
- **Corrida:** o nível só sobe por botão, depois de 2 corridas no verde e sem piora nas 24 h (respondida no check-in do dia seguinte). O nível nunca passa da semana prevista no calendário. Semanas 6 e 10 usam a versão de descarga.
- **Corda:** sempre opcional, com botão "Pular hoje". Começa na Fase 2 e sobe só depois de uma sessão sem dor nas 24 h.
- **Descarga:** semanas 6 (25–31/01) e 10 (22–28/02), com séries reduzidas. Dá para antecipar em Mais.
- **Dia de trabalho pesado:** o check-in sugere normal, reduzido, treino de 15 minutos ou descanso pelo sono e pelo turno. Adiar ou trocar o treino não tem penalidade.
- **Calorias:** o app mostra a regra de ajuste como sugestão. Ele nunca muda a meta sozinho.
- **Semáforo lombar:** verde, amarelo, vermelho e emergência. Sinais de emergência mandam procurar atendimento imediato (pronto-socorro ou SAMU 192).
- **Datas finais:** o dia 90 é 17/03/2027; a semana 13 termina em 21/03/2027. O calendário marca os dois.
- O app não faz diagnóstico nem substitui avaliação profissional.

## 6. Testes executados

Feitos no Google Chrome (computador), em tela de celular de 390 × 844, com relógio simulado:

1. 18/12 mostra o Treino 001 e "Dia 1 de 90".
2. 21/12 mostra Semana 1, Fase 1, Força A e Core nível 1.
3. Marcar uma série salva as repetições e inicia o descanso de 75 s, que termina no tempo certo.
4. 23/12 mostra a corrida da semana 1 com 28 min no total.
5. Cronômetro de corrida: etapa certa aos 6 min; a pausa congela o tempo; depois de recarregar a página, o tempo decorrido é recuperado pelo relógio real; ao terminar, a corrida fica registrada com a semana da planilha.
6. Calendário com entrada + 13 semanas e marcas em 17/03 (dia 90) e 21/03 (fim da semana 13).
7. Em 05/01, o app continua na Fase 1 e mostra o aviso de que a data seria da Fase 2.
8. Semáforo amarelo com dor 6 (habitual 2); sinal de emergência mostra a orientação de atendimento imediato.
9. Alimentação soma calorias; água soma 500 mL.
10. Gráfico de peso com média de 7 dias.
11. Relatório em texto gerado.
12. Backup: arquivo inválido recusado; backup de versão futura recusado; restauração recupera todos os registros.
13. Fase 2 liberada só depois dos 5 critérios marcados e da confirmação.
14. Dados de uma versão antiga continuam presentes ao abrir o app (migração).
15. Service worker ativo; com a conexão desligada, o app abre e mantém os registros.
16. Nenhum erro de JavaScript durante os testes.

## 7. Ainda não testado

- Instalação num celular Android real e o botão "Instalar app" do Chrome.
- Som e vibração num aparelho real.
- Hospedagem real no GitHub Pages.
- Atualização de versão com o aviso "Nova versão disponível".
- Download do arquivo de backup no Android.

## 8. Limitações conhecidas

- **Som com tela bloqueada:** os avisos sonoros e a vibração só funcionam com o app aberto e a tela ligada. Com a tela bloqueada, o tempo continua contando certo e é recuperado ao voltar, mas sem bipes. O app tenta manter a tela acesa durante os cronômetros, quando o navegador permite.
- **Dados só neste aparelho:** não há sincronização. Limpar os dados do Chrome, desinstalar o app ou trocar de endereço apaga os registros sem backup.
- **iPhone:** não é o foco da V1. Deve abrir no Safari, mas não foi testado.
- **Calorias:** você digita as calorias e a proteína de cada refeição. O app não tem tabela de alimentos.
- **Imagens dos exercícios, fotos comparativas, voz, GPS, relógio e integração com IA:** reservados para a V2.
