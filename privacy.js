// Beta privacy centre. No remote storage or consent tracking is added.
const legalDate='27/12/2026'
const legalText={
 privacy:['Política de privacidade',`<p>Versão beta · ${legalDate}</p>
 <h3>Dados e finalidade</h3><p>O Clareza organiza receitas, despesas, metas, contas, cartões e investimentos. Não exige cadastro, CPF, senha bancária ou Open Finance. Os registros financeiros e até 30 mensagens do chat normal ficam no IndexedDB. O modo privado mantém a conversa apenas na memória. As preferências, o histórico e as cópias locais permanecem no armazenamento deste navegador. Não há sincronização entre dispositivos.</p>
 <h3>Proteção e retenção</h3><p>Os dados ficam no aparelho até você excluí-los ou limpar o navegador. Por padrão, não são criptografados pelo Clareza. Em Ajustes, você pode ativar a proteção por senha (AES-GCM), que também permite bloquear a tela por inatividade. Guarde uma cópia protegida; esquecer a senha pode impedir a recuperação. A proteção não impede todos os riscos de um dispositivo comprometido.</p>
 <h3>Serviços externos</h3><p>O GitHub Pages hospeda o site e pode processar identificadores técnicos, como IP e registros de acesso. A consulta opcional de cotações envia códigos de ativos e intervalos de datas ao Banco Central, Coinbase, Mercado Bitcoin ou brapi; estes serviços podem receber IP e metadados. A chave brapi, quando fornecida, é enviada apenas à brapi e mantida na sessão. Não enviamos saldos, aportes ou nomes de instituições às fontes de cotação. Códigos e datas podem revelar interesses financeiros.</p>
 <p>O reconhecimento de voz, quando autorizado, pode processar áudio fora do aparelho pelo serviço do navegador. A leitura de arquivos e a análise textual local não exigem envio ao Clareza. O formulário externo de avaliação recebe somente o que você enviar nele, além dos dados técnicos que o Google possa coletar. Não envie extratos, senhas, documentos ou dados financeiros pelo formulário.</p>
 <h3>Escolhas e direitos</h3><p>Você pode acessar, corrigir, exportar e apagar seus registros locais, desativar consultas automáticas e optar por não usar voz ou avaliação. A exclusão local não apaga arquivos baixados ou informações já enviadas a terceiros. Os direitos previstos na LGPD permanecem aplicáveis; use o canal de contato beta para solicitar informações ou comunicar problemas de privacidade.</p>
 <p>Este é um projeto em teste. A identificação formal e o canal dedicado do responsável ainda precisam ser definidos antes da abertura comercial.</p>
 <p>Políticas externas: <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noopener noreferrer">GitHub</a> · <a href="https://policies.google.com/privacy?hl=pt-BR" target="_blank" rel="noopener noreferrer">Google</a>.</p>`],
 terms:['Termos de uso',`<p>Versão beta · ${legalDate}</p><h3>Uso gratuito em teste</h3><p>O Clareza é uma ferramenta de organização financeira, simulações e acompanhamento informativo. Não é banco, corretora, consultoria de investimentos ou serviço de pagamento. Não realiza operações financeiras nem acessa contas bancárias.</p><h3>Informações e limitações</h3><p>Cotações e estimativas podem estar atrasadas, indisponíveis ou divergir do extrato da instituição. Confira dados e impostos na fonte oficial antes de tomar decisões. Não há promessa de rentabilidade, ausência de falhas ou disponibilidade contínua. A beta pode receber alterações; mantenha cópias dos seus registros.</p><h3>Seus direitos</h3><p>Não é necessário contratar uma assinatura para testar. Nenhuma cláusula limita direitos assegurados por lei. Os termos serão revistos antes de eventual lançamento comercial, com informações claras sobre contratação, preço, renovação e cancelamento.</p>`],
 cookies:['Cookies e armazenamento',`<p>O código do Clareza não instala cookies de publicidade, pixels de rastreamento ou analytics. Usa armazenamento local para registros, preferências de tema, tutorial, cópias e funcionamento offline. Você pode apagar os dados do aplicativo ou limpar o armazenamento do site pelo navegador.</p><p>O site de hospedagem e os serviços externos podem ter suas próprias políticas. Recursos opcionais não são necessários para usar o controle financeiro manual. Não há consentimento publicitário a conceder nesta versão.</p>`],
 billing:['Cobranças, cancelamento e reembolso',`<p>A beta atual é gratuita. Não coleta dados de cartão nem realiza cobrança, assinatura ou renovação. Não existe pagamento a cancelar ou reembolsar nesta versão.</p><p>Se futuramente houver plano pago, as condições de preço, renovação, cancelamento e reembolso serão apresentadas antes da contratação, respeitando inclusive o direito de arrependimento previsto na legislação quando aplicável.</p>`],
 support:['Suporte e avaliação',`<p>Use o formulário externo para relatar erros, sugerir melhorias ou informar dúvidas de privacidade. O envio é opcional. Você continuará usando o aplicativo sem preencher nada.</p><p>Ao continuar, você abrirá o Google Forms, sujeito às políticas do Google. Não inclua extratos, senhas, CPF, dados bancários ou informações de terceiros. Nenhum lançamento será preenchido ou enviado automaticamente.</p>`]
}
function legalAction(a){
 const k=a.slice(6)
 if(k==='center'){
  return popup('Central de privacidade', '<p>Controle seus registros e saiba como o Clareza funciona.</p>'+actions(btn('Política de privacidade','legal:privacy'),btn('Termos de uso','legal:terms'),btn('Cookies e armazenamento','legal:cookies'),btn('Cobranças e reembolso','legal:billing'),btn('Suporte e avaliação','legal:support'))+'<h3>Seus dados</h3>'+actions(btn('Baixar cópia','backup'),btn('Apagar dados deste navegador','legal:erase','','negative')))
 }
 if(k==='feedbackOpen'){
  window.open('https://docs.google.com/forms/d/e/1FAIpQLSdZEd5vfdIv3pcIfmWngvY6vBhYI6G2VwVJqc_mgTCs232NeQ/viewform?usp=publish-editor','_blank','noopener,noreferrer');return
 }
 if(k==='erase'){
  return popup('Apagar dados deste navegador','<p>Esta ação apaga lançamentos, investimentos, preferências, histórico, senha e cópias locais do Clareza. Não apaga arquivos baixados nem envios externos. Faça uma cópia primeiro. Feche outras abas do Clareza antes de continuar.</p>'+field('eraseConfirm','Digite APAGAR para confirmar','text','','required autocomplete="off" pattern="APAGAR"')+'<p id="eraseStatus" role="alert"></p>',async f=>{
   if(f.eraseConfirm!=='APAGAR'||busy)return
   try{
    busy=true;await vault('erase');vaultNotify()
    const keys=[db,old,db+'_copy',db+'_last','clarezaDark','clarezaTour','clarezaStart']
    keys.forEach(k=>localStorage.removeItem(k))
    if(keys.some(k=>localStorage.getItem(k)!==null))throw Error('Não foi possível apagar todos os registros.')
    location.reload()
   }catch(e){busy=false;$('eraseStatus').textContent=e.message||'Falha ao apagar os dados. Confira o armazenamento.'}
  },'Apagar definitivamente')
 }
 const doc=legalText[k]
 if(doc)popup(doc[0],'<div class="legal-copy">'+doc[1]+'</div>'+(k==='support'?actions(btn('Continuar para o formulário','legal:feedbackOpen','','primary')):'')+actions(btn('Central de privacidade','legal:center')))
}
