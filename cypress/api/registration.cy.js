describe('Customer Registration API', () => {
  before(() => {
    cy.establishSession();
  });

  context('POST /rest/default/V1/customers', () => {
    it('creates a new account with valid data', () => {
      cy.buildCustomerPayload().then((payload) => {
        cy.registerCustomer(payload).then((response) => {
          expect(response.status).to.eq(200);
          expect(response.body).to.have.property('id');
          expect(response.body.email).to.eq(payload.customer.email);
          expect(response.body.firstname).to.eq(payload.customer.firstname);
          expect(response.body.lastname).to.eq(payload.customer.lastname);
        });
      });
    });

    it('rejects a duplicate email', () => {
      cy.buildCustomerPayload().then((payload) => {
        cy.registerCustomer(payload).then((firstResponse) => {
          expect(firstResponse.status).to.eq(200);

          cy.registerCustomer(payload).then((duplicateResponse) => {
            expect(duplicateResponse.status).to.be.oneOf([400, 401, 403]);
            expect(duplicateResponse.body).to.have.property('message');
            expect(duplicateResponse.body.message.toLowerCase()).to.include('email');
          });
        });
      });
    });

    it('rejects missing required fields', () => {
      cy.apiRequest({
        method: 'POST',
        path: '/customers',
        body: {
          customer: {
            email: 'incomplete@mailinator.com',
          },
          password: Cypress.env('defaultPassword'),
        },
      }).then((response) => {
        expect(response.status).to.be.oneOf([400, 401, 403]);
        expect(response.body).to.have.property('message');
      });
    });

    it('rejects an invalid email format', () => {
      cy.fixture('customer').then((data) => {
        const payload = {
          customer: {
            ...data.invalidCustomer.customer,
            email: 'invalid-email-format',
          },
          password: Cypress.env('defaultPassword'),
        };

        cy.registerCustomer(payload).then((response) => {
          expect(response.status).to.be.oneOf([400, 401, 403]);
          expect(response.body).to.have.property('message');
        });
      });
    });

    it('rejects a password that is too weak', () => {
      cy.buildCustomerPayload({ password: '123' }).then((payload) => {
        cy.registerCustomer(payload).then((response) => {
          expect(response.status).to.be.oneOf([400, 401, 403]);
          expect(response.body).to.have.property('message');
        });
      });
    });
  });

  context('POST /rest/default/V1/customers/isEmailAvailable', () => {
    it('says a fresh email is available', () => {
      cy.buildCustomerPayload().then((payload) => {
        cy.apiRequest({
          method: 'POST',
          path: '/customers/isEmailAvailable',
          body: {
            customerEmail: payload.customer.email,
            websiteId: 1,
          },
        }).then((response) => {
          expect(response.status).to.eq(200);
          expect(response.body).to.eq(true);
        });
      });
    });

    it('says a registered email is taken', () => {
      cy.buildCustomerPayload().then((payload) => {
        cy.registerCustomer(payload).then((registerResponse) => {
          expect(registerResponse.status).to.eq(200);

          cy.apiRequest({
            method: 'POST',
            path: '/customers/isEmailAvailable',
            body: {
              customerEmail: payload.customer.email,
              websiteId: 1,
            },
          }).then((response) => {
            expect(response.status).to.eq(200);
            expect(response.body).to.eq(false);
          });
        });
      });
    });
  });
});
