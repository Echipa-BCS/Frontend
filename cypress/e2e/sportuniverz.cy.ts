describe('SportUniverz - Test Automat End-to-End (Cypress)', () => {
  beforeEach(() => {
    cy.visit('http://localhost:5173');
  });

  it('1. Autentificare valida cu cont de student si redirectionare catre /cautare', () => {
    cy.contains('STUDENT: 40% reducere automată').should('be.visible');

    cy.get('input[type="email"]').clear().type('alex.popescu@student.usv.ro');
    cy.get('input[type="password"]').clear().type('password123');
    cy.get('button[type="submit"]').click();

    cy.url({ timeout: 10000 }).should('include', '/cautare');
  });

  it('2. Respingere autentificare la introducerea unei parole gresite', () => {
    cy.get('input[type="email"]').clear().type('alex.popescu@student.usv.ro');
    cy.get('input[type="password"]').clear().type('parola_gresita');
    cy.get('button[type="submit"]').click();

    cy.contains('Email sau parolă incorecte').should('be.visible');
    cy.url().should('not.include', '/cautare');
  });

  it('3. Filtrarea terenurilor sportive dupa tipul de sport (SearchPage)', () => {
    // Autentificare
    cy.get('input[type="email"]').clear().type('alex.popescu@student.usv.ro');
    cy.get('input[type="password"]').clear().type('password123');
    cy.get('button[type="submit"]').click();
    cy.url({ timeout: 10000 }).should('include', '/cautare');

    // Selectam "Tenis" din al doilea dropdown (Tip sport) si apasam Cauta
    cy.get('select').eq(1).select('Tenis');
    cy.contains('button', 'Caută').click();

    // Verificam ca apare terenul de tenis si reducerea de 40%
    cy.contains('span', 'Tenis').should('be.visible');
    cy.contains('-40%').should('be.visible');
  });

  it('4. Flux rezervare: selectare teren, blocare interval orar si alegere echipament', () => {
    // Pasul 1: Autentificare
    cy.get('input[type="email"]').clear().type('alex.popescu@student.usv.ro');
    cy.get('input[type="password"]').clear().type('password123');
    cy.get('button[type="submit"]').click();
    cy.url({ timeout: 10000 }).should('include', '/cautare');

    // Pasul 2: Alegerea primului teren disponibil
    cy.contains('button', 'Alege acest teren', { timeout: 10000 }).first().click();
    cy.url().should('include', '/rezervare/interval');

    // Pregatim interceptarea cererii de echipamente INAINTE sa trecem la pasul urmator
    cy.intercept('GET', '**/api/echipamente*').as('getEchipamente');

    // Pasul 3: Selectam ziua de "Mâine" si blocam primul slot disponibil
    cy.contains('button', 'Mâine').click();
    cy.contains('button', 'Blochează slotul', { timeout: 10000 }).should('not.be.disabled').click();
    cy.url({ timeout: 10000 }).should('include', '/rezervare/echipament');

    // Pasul 4: Asteptam finalizarea incarcarii echipamentelor si adaugam 1 bucata
    cy.wait('@getEchipamente');
    cy.contains('h1', 'Alege echipamentul sportiv').should('be.visible');
    cy.contains('button', '+', { timeout: 10000 }).not(':disabled').first().click();
    cy.contains('Echipament selectat').should('be.visible');

    // Continuam spre plata
    cy.contains('button', 'Continuă spre plată').click();
    cy.url({ timeout: 10000 }).should('include', '/rezervare/plata');
  });
});