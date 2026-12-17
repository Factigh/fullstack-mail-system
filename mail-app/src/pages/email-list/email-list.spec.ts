import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { testProviders } from '../../testing/test-providers';
import { EmailService } from '../../services/email.service';
import { EmailListPage } from './email-list';

describe('EmailListPage', () => {
  let fixture: ComponentFixture<EmailListPage>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmailListPage],
      providers: testProviders,
    }).compileComponents();

    fixture = TestBed.createComponent(EmailListPage);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('shows the emails of the first page', async () => {
    const request = http.expectOne((r) => r.url === '/api/v1/emails');
    expect(request.request.params.get('page')).toBe('0');
    request.flush({
      data: [
        {
          id: '6f1c2a3e-0000-4000-8000-000000009c01',
          from: 'alex.becker@mni.thm.de',
          subject: 'Meeting notes',
          status: 'draft',
          source: 'intern',
          createdAt: '2026-11-02T09:00:00Z',
          updatedAt: '2026-11-02T09:00:00Z',
          sentAt: null,
          attachmentCount: 0,
        },
      ],
      page: 0,
      size: 8,
      totalElements: 1,
      totalPages: 1,
    });
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Meeting notes');
  });

  it('shows the message of the backend when loading fails', async () => {
    http
      .expectOne((r) => r.url === '/api/v1/emails')
      .flush({ title: 'Bad Request', status: 400, detail: 'One or more request parameters are invalid.' }, { status: 400, statusText: 'Bad Request' });
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('One or more request parameters are invalid.');
    expect(fixture.nativeElement.textContent).toContain('Try again');
  });

  it('loads the page and the sidebar counts again on "Try again"', async () => {
    http.expectOne((r) => r.url === '/api/v1/emails').flush('', { status: 502, statusText: 'Bad Gateway' });
    await fixture.whenStable();

    const changesBefore = TestBed.inject(EmailService).changes();
    (fixture.nativeElement.querySelector('.state button') as HTMLButtonElement).click();

    expect(TestBed.inject(EmailService).changes()).toBe(changesBefore + 1);
    fixture.detectChanges();
    http.expectOne((r) => r.url === '/api/v1/emails');
  });
});
