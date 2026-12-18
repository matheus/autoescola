const main = document.querySelector('main')
const money = cents => (cents / 100).toLocaleString('pt-BR', {style:'currency', currency:'BRL'})
const price = 10000
// Parcelas em centavos para R$ 1.000 na simulação RecargaPay.
const credit = [103080, 53075, 35570, 27170, 21760]
const vehicles = {Carro:'B', Moto:'A'}
const drawings = {
  Carro:'<path fill="#0783bf" d="M9 54V38l10-5 14-20h45l17 20 18 6 4 15Z"/><path fill="#daf4ff" d="M27 32l10-14h15v14zm31 0V18h17l12 14Z"/><path stroke="#fff" stroke-width="4" d="M103 41h10"/><path stroke="#ef4242" stroke-width="6" d="M9 40h8"/>',
  Moto:'<path stroke="#143853" stroke-width="5" fill="none" d="M29 54l42-20 12-23H70m11 7 13 36M28 54h30l15-23"/><path fill="#0783bf" d="M9 22l38 7q21-17 32-2L59 50H46Z"/><path stroke="#143853" stroke-width="6" d="M16 21l31 6"/><path fill="#ef4242" d="M8 19h10v7H8z"/>'
}
function icon(v){
  const wheels = [29,94].map(x=>`<circle cx="${x}" cy="54" r="12" fill="white" stroke="#143853" stroke-width="6"/><circle cx="${x}" cy="54" r="4" fill="#809ab2"/>`).join('')
  return `<svg aria-hidden="true" viewBox="0 0 124 76"><ellipse cx="62" cy="69" rx="60" ry="3" fill="#deebf5"/>${v==='Moto'? wheels+drawings[v]:drawings[v]+wheels}</svg>`
}
let step = 0
const selected = new Set(), done = new Set()
const counts = {Carro:2, Moto:2}
const categories = () => Object.keys(vehicles).filter(v=>selected.has(v))
function stages(){
  return [
    ['Curso teórico',0],
    ['Exame psicotécnico',9000], ['Exame médico',9000],
    ['Exame toxicológico',13000], ['Exame teórico',5283],
    ...categories().map(v=>['Exame prático de '+v.toLowerCase(),5283])
  ]
}
const none = 'Não comecei nada'
const periods = ['Manhã','Tarde','Noite']
const preferred = new Set()
let availability = ''
function readyForPractice(){
  return stages().every(([name])=>name.startsWith('Exame prático') ? !done.has(name) : done.has(name))
}
function scheduling(){
  main.querySelector('h1').insertAdjacentHTML('beforebegin',`
    <aside>🎉 <b>Parabéns pela aprovação no exame teórico!</b>
      <div>Agora falta pouco para conquistar sua CNH!</div>
    </aside>`)
  main.insertAdjacentHTML('beforeend',`
    <section class="schedule">
      <h2>Quais horários funcionam melhor para você?</h2>
      <small>Escolha um ou mais períodos. A equipe vai confirmar a disponibilidade pelo WhatsApp.</small>
      <div class="periods">${periods.map(period=>`<label><input type="checkbox" value="${period}" ${preferred.has(period)?'checked':''}>${period}</label>`).join('')}</div>
      <label class="details">Dias e horários específicos (opcional)
        <textarea rows="2" maxlength="180" placeholder="Ex. Segundas e quartas depois das 18h"></textarea>
      </label>
    </section>`)
  const field=main.querySelector('textarea')
  field.value=availability
  field.oninput=()=>availability=field.value
  main.querySelector('.schedule').hidden=!calculate().base
}
function choices(items, set){
  main.insertAdjacentHTML('beforeend',items.map(key=>`
    <label>${step?key:''}<input type="checkbox" value="${key}" ${set.has(key)?'checked':''}>
    ${step?'':icon(key)+key+'<small>Categoria '+vehicles[key]+'</small>'}</label>`).join(''))
  main.onchange = ({target})=>{
    if(target.checked){
      if(target.value===none) set.clear()
      else set.delete(none)
      set.add(target.value)
    } else set.delete(target.value)
    main.querySelectorAll('input').forEach(input=>input.checked=set.has(input.value))
    main.querySelector('.primary').disabled=!set.size
  }
}
function render(){
  main.onchange=null
  main.dataset.step=step
  const titles=['Qual categoria você quer tirar?', 'Quais etapas você já concluiu?', 'Quantas aulas pretende fazer?', 'Seu orçamento']
  const hints=['Escolha carro, moto ou as duas opções.', 'Marque tudo o que já fez. Vamos calcular só o que falta.', 'Cada aula custa '+money(price)+'. Considere o mínimo de 2 por categoria, contando as que já fez.', categories().join(' + ')]
  main.innerHTML=`${step<3?`<strong>Etapa ${step+1} de 3</strong><div class="track">${[0,1,2].map(i=>`<i class="${i<=step?'active':''}"></i>`).join('')}</div>`:''}
    <h1 tabindex="-1">${titles[step]}</h1><p>${hints[step]}</p>`
  if(step===0){
    choices(Object.keys(vehicles),selected)
    const group=document.createElement('div')
    group.className='choices'
    group.append(...main.querySelectorAll('label'))
    main.append(group)
  } else if(step===1){
    const keys=[none,...stages().map(([name])=>name)]
    for(const key of done) if(!keys.includes(key)) done.delete(key)
    choices(keys,done)
  } else if(step===2){
    for(const v of categories()){
      main.insertAdjacentHTML('beforeend',`<label>Aulas de ${v.toLowerCase()}<select name="${v}">${Array.from({length:11},(_,i)=>`<option ${counts[v]===i?'selected':''}>${i}</option>`).join('')}</select></label>`)
    }
    if(readyForPractice()) scheduling()
    main.onchange=({target})=>{
      if(target.type==='checkbox'){
        if(target.checked) preferred.add(target.value)
        else preferred.delete(target.value)
      } else if(target.matches('select')){
        counts[target.name]=Number(target.value)
        const schedule=main.querySelector('.schedule')
        if(schedule) schedule.hidden=!calculate().base
      }
    }
  } else result()
  main.insertAdjacentHTML('beforeend',`<nav>${step?'<button id="back">← Voltar</button>':''}
    ${step===3?'<button id="restart">Recomeçar</button>':`<button class="primary" ${step<2 && !(step?done:selected).size?'disabled':''}>${step===2?'Ver orçamento':'Continuar'} →</button>`}</nav>`)
  if(step) main.querySelector('#back').onclick=()=>{step--; render()}
  if(step<3) main.querySelector('.primary').onclick=()=>{step++; render()}
  else main.querySelector('#restart').onclick=()=>location.reload()
  main.querySelector('h1').focus({preventScroll:true})
  window.scrollTo(0,0)
}
function calculate(){
  const outside=stages().filter(([name])=>!done.has(name))
  const lessons=categories().map(v=>{
    const n=counts[v]
    return [n+' aula'+(n===1?'':'s')+' de '+v.toLowerCase(), n*price]
  })
  const sum=rows=>rows.reduce((total,[,value])=>total+value,0)
  const base=sum(lessons)
  return {outside, lessons, external:sum(outside), base,
    payments:credit.map(amount=>Math.round(base*amount/100000))}
}
function nextStep(){
  if(done.has(none)){
    return `<aside class="next-step">
      <strong>Sua primeira etapa</strong>
      <h2>Baixe o app CNH do Brasil e faça seu cadastro para o curso teórico</h2>
      <div class="downloads">
        <a href="https://apps.apple.com/br/app/carteira-digital-de-tr%C3%A2nsito/id1275057217" target="_blank" rel="noopener noreferrer">Baixar para iPhone ↗</a>
        <a href="https://play.google.com/store/apps/details?id=br.gov.serpro.cnhe&amp;hl=pt_BR" target="_blank" rel="noopener noreferrer">Baixar para Android ↗</a>
      </div>
      <ol>
        <li>Abra o app e entre com sua conta <b>gov.br</b>.</li>
        <li>Toque em <b>Condutor</b>.</li>
        <li>Selecione <b>Primeira Habilitação</b>.</li>
        <li>Preencha o formulário de cadastro.</li>
      </ol>
      <div>Ao concluir o cadastro, o app vai direcionar você para o curso teórico.</div>
    </aside>`
  }
  if(!done.has('Curso teórico') || done.has('Exame teórico') ||
     [...done].some(name=>name.startsWith('Exame prático'))) return ''
  let action, url
  if(done.size===1){
    action='Agende os exames psicotécnico e médico.'
    url='https://www.detran.sp.gov.br/detransp/pb/servico/habilitacao/_iniciar_processo_primeira_habilitacao?id=carta_de_servico_iniciar_processo_primeira_habilitacao'
  } else if(done.has('Exame psicotécnico') && done.has('Exame médico')){
    action='Agende o exame teórico.'
    url='https://www.detran.sp.gov.br/detransp/pb/servico/habilitacao/agendar_ou_cancelar_exame_teorico?id=carta_de_servico_agendar_ou_cancelar_exame_teorico'
  } else return ''
  return `<aside class="next-step"><strong>Sua próxima etapa</strong>
    <div>${action}</div>
    <a href="${url}" target="_blank" rel="noopener noreferrer">Agendar no Detran-SP ↗</a>
  </aside>`
}
function result(){
  const {outside,lessons,external,base,payments}=calculate()
  const message=['Olá, Autoescola Aline! Fiz esta simulação para '+categories().join(' e ')+'.']
  function section(title,rows,total){
    message.push('', '*'+title+'*')
    let html='<section><h2>'+title+'</h2>'
    for(const [name,value] of rows){
      const amount=!value && rows===outside?'Sem custo previsto':money(value)
      message.push(name+' — '+amount)
      html+=`<div class="row"><span>${name}</span><b>${amount}</b></div>`
    }
    message.push('Subtotal — '+money(total))
    main.insertAdjacentHTML('beforeend',html+`<div class="subtotal">Subtotal <b>${money(total)}</b></div></section>`)
  }
  section('Fora da autoescola',outside,external)
  section('Na autoescola',lessons,base)
  if(base && readyForPractice()){
    const times=[...preferred,availability.trim()].filter(Boolean).join(' · ')
    if(times){
      message.push('', 'Horários de preferência — '+times)
      main.insertAdjacentHTML('beforeend','<aside>Horários de preferência<div></div></aside>')
      main.querySelector('aside div').textContent=times
    }
  }
  main.querySelector('p').insertAdjacentHTML('afterend','<article></article>')
  if(base){
    main.insertAdjacentHTML('beforeend',`<div class="payment">
      <label>Dinheiro ou Pix<b>${money(base)}</b><input type="radio" name="pay" value="0" checked></label>
      <h2>Quer parcelar as aulas no cartão? Veja os valores</h2>
      <small>As parcelas incluem apenas as aulas e as taxas estimadas do cartão. Escolha uma opção para atualizar o total.</small>
      ${payments.map((amount,i)=>`<label><em>${i+1}x</em><span>${money(amount)}<small>Total das aulas · ${money(amount*(i+1))}</small></span><input type="radio" name="pay" value="${i+1}"></label>`).join('')}
      </div>`)
  }
  main.insertAdjacentHTML('beforeend',`<div id="summary" aria-live="polite"></div>${nextStep()}<a id="whatsapp" target="_blank" rel="noopener">Chamar no WhatsApp</a>`)
  function update(n){
    const paid=n?payments[n-1]*n:base
    const total='Total estimado'
    const method=!base?'Sem aulas a pagar':n?`Crédito · ${n}x de ${money(payments[n-1])} (acréscimo de ${money(paid-base)})`:'Dinheiro ou Pix'
    main.querySelector('article').innerHTML=`${total}<b>${money(external+paid)}</b><small>${method}</small>`
    main.querySelector('#summary').innerHTML=base?`<h2>${total} · ${money(external+paid)}</h2><small>${money(external)} fora da autoescola + ${money(paid)} em aulas</small><small>${method}</small>`:''
    main.querySelector('#whatsapp').href='https://wa.me/5516999637970?text='+encodeURIComponent([...message,'',method,total+' — '+money(external+paid)].join('\n'))
  }
  main.onchange=({target})=>update(Number(target.value))
  update(0)
}
render()
