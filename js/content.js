/* Fill-in file for the site: the film, the documents, team bios, the coach and a contact address.
   Anything left empty ('') is simply not shown, so an unfinished item never leaves a gap on the page. */
window.JINDO_CONTENT = {
  // A web address, or a file placed in this package, for example 'film/JindoMed-film.mp4'
  film: '',

  // Put the PDF into docs/ and write its path in `file`
  documents: [
    { name: 'Business Attachment', note: 'Autonomous transport for hospital beds. PDF, 8 pages.', file: 'docs/JindoMed-Business-Attachment.pdf' },
    { name: 'STEM Attachment', note: 'How the robot and JindoCloud work. PDF.', file: '' },
  ],

  // Team photos. `group` is the wide picture, `order` its caption from left to right.
  photos: {
    group: 'img/team/group-2.webp', groupSmall: 'img/team/group-2s.webp', order: ['Nicole', 'Andy', 'Emma', 'Candice', 'Ryan'],
    Emma: 'img/team/emma.webp', Andy: 'img/team/andy.webp', Ryan: 'img/team/ryan.webp', Candice: 'img/team/candice.webp', Nicole: 'img/team/nicole.webp',
  },

  // One line each
  bios: { Emma: '', Andy: '', Ryan: '', Candice: '', Nicole: '' },
  coach: { name: '', role: 'Coach', bio: '' },

  // An address the team is happy to publish
  email: '',
};
