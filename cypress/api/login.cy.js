describe('Customer Login API', () => {
  let registeredCustomer;
  let registeredPassword;

  before(() => {
    cy.establishSession();

    cy.buildCustomerPayload().then((payload) => {
      registeredCustomer = payload.customer;
      registeredPassword = payload.password;

      cy.registerCustomer(payload).then((response) => {
        expect(response.status).to.eq(200);
      });
    });
  });

  context('POST /rest/default/V1/integration/customer/token', () => {
    it('returns a token for valid credentials', () => {
      cy.loginCustomer(registeredCustomer.email, registeredPassword).then((response) => {
        expect(response.status).to.eq(200);
        expect(response.body).to.be.a('string');
        expect(response.body.length).to.be.greaterThan(10);
      });
    });

    it('rejects a wrong password', () => {
      cy.loginCustomer(registeredCustomer.email, 'WrongPassword@999').then((response) => {
        expect(response.status).to.be.oneOf([400, 401, 403]);
        expect(response.body).to.have.property('message');
        expect(response.body.message.toLowerCase()).to.match(/sign in|password|credentials/i);
      });
    });

    it('rejects an unknown email', () => {
      cy.loginCustomer('nonexistent.user@mailinator.com', Cypress.env('defaultPassword')).then(
        (response) => {
          expect(response.status).to.be.oneOf([400, 401, 403]);
          expect(response.body).to.have.property('message');
        },
      );
    });

    it('rejects a missing username', () => {
      cy.apiRequest({
        method: 'POST',
        path: '/integration/customer/token',
        body: {
          password: registeredPassword,
        },
      }).then((response) => {
        expect(response.status).to.be.oneOf([400, 401, 403]);
        expect(response.body).to.have.property('message');
      });
    });

    it('rejects a missing password', () => {
      cy.apiRequest({
        method: 'POST',
        path: '/integration/customer/token',
        body: {
          username: registeredCustomer.email,
        },
      }).then((response) => {
        expect(response.status).to.be.oneOf([400, 401, 403]);
        expect(response.body).to.have.property('message');
      });
    });
  });

  context('Authenticated customer profile', () => {
    it('loads profile with a valid token', () => {
      cy.loginCustomer(registeredCustomer.email, registeredPassword).then((loginResponse) => {
        expect(loginResponse.status).to.eq(200);
        const token = loginResponse.body;

        cy.apiRequest({
          method: 'GET',
          path: '/customers/me',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }).then((profileResponse) => {
          expect(profileResponse.status).to.eq(200);
          expect(profileResponse.body.email).to.eq(registeredCustomer.email);
          expect(profileResponse.body.firstname).to.eq(registeredCustomer.firstname);
          expect(profileResponse.body.lastname).to.eq(registeredCustomer.lastname);
        });
      });
    });

    it('rejects a bogus token', () => {
      cy.apiRequest({
        method: 'GET',
        path: '/customers/me',
        headers: {
          Authorization: 'Bearer invalid-token-value',
        },
      }).then((response) => {
        expect(response.status).to.be.oneOf([401, 403]);
        expect(response.body).to.have.property('message');
      });
    });
  });
});
