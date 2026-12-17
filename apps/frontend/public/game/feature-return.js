// The enclosing game already offers “Retour au lieu”. A standalone page
// still has a regular link, with no attempt to escape a sandboxed frame.
if(window.parent!==window)for(const link of document.querySelectorAll('[data-standalone-return]'))link.hidden=true;
