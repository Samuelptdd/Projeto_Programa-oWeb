# Site do Evento

**Divulgação, playlist, galeria de fotos e inscrições online para um evento de igreja.**

![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A5%2022.9-339933?logo=nodedotjs&logoColor=white)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![Dependências](https://img.shields.io/badge/depend%C3%AAncias-nenhuma-success)

> 🚧 **Primeira versão.** O front-end foi feito com HTML, CSS e JavaScript puros, e o backend com Node.js puro, para criar uma primeira versão simples antes de evoluir o projeto. Os textos, e contatos atuais são **fictícios**, imagens ja mostram o evento real.

## Sobre a API
 
A API é um servidor simples em Node.js, sem frameworks, que entrega as páginas do site e cuida de quatro tarefas:
 
- **Cadastro:** recebe nome, e-mail e CPF, valida o CPF, impede inscrições repetidas e salva tudo em um arquivo JSON.
- **Música:** monta a playlist automaticamente a partir dos arquivos da pasta `assets/music`.
- **Galeria:** monta o carrossel de fotos a partir da pasta `assets/gallery`.
- **Exportação:** permite aos administradores baixarem a lista de inscrições em CSV, protegida por senha.
As inscrições e a senha de administrador ficam fora do GitHub (`data/` e `.env`), porque contêm dados pessoais.

## 🗺 Próximos passos

- [ ] Adotar um framework no front-end e no back-end
- [ ] Usar uma biblioteca de UI, como o Tailwind
- [ ] Trocar o arquivo JSON por um banco de dados
- [ ] Ferramentas para deixar a API mais robusta (testes automatizados, logs, etc.)
- [ ] Hospedagem com HTTPS

## 👤 Autor

Desenvolvido por [@Samuelptdd](https://github.com/Samuelptdd).

 ---
## Avaliação em pares
### 02 / 09 / 2026
 ---
 1. **Semântica & Acessibilidade:**
	 - Corrigir `lang="en"` para `lang="pt-BR"`.
	 - Substituir tags obsoletas (`font` e `align`) por HTML e CSS modernos.
	 - Adicionar `label` aos campos do formulário.
	 - Organizar os títulos usando um `h1` principal e `h2` nas seções.
	 - Remover IDs duplicados e revisar os textos alternativos das imagens.


 2. **Desing e CSS**
	 - O layout possui larguras e imagens fixas, podendo apresentar problemas em celulares.
	 - Criar um arquivo CSS separado e utilizar media queries.
	 - Evitar o uso de `&nbsp;` para espaçamento e padronizar o idioma dos textos.
	 - Revisar contraste, foco dos controles e consistência visual.

 3. **Pontos de Atenção**
	 - O formulário aponta para `register.php`, mas esse arquivo não está presente.
	 - Corrigir a capitalização do nome de `Galo_BackGround_Preto.png` para evitar falhas em servidores Linux.
	 - Fechar corretamente a tag `audio`.
	 - Implementar o JavaScript dos botões de música e biblioteca.
	 - Alterar o título da página, atualmente definido como `Document`.


 **Avaliação geral:**

 O projeto apresenta uma estrutura inicial funcional, mas precisa de melhorias em semântica, acessibilidade, responsividade e organização do CSS antes da entrega.
