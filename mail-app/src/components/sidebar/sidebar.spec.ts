import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { testProviders } from '../../testing/test-providers';
import { Sidebar } from './sidebar';

describe('Sidebar', () => {
  let fixture: ComponentFixture<Sidebar>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Sidebar],
      providers: testProviders,
    }).compileComponents();

    fixture = TestBed.createComponent(Sidebar);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('shows the number of drafts and failed emails from the backend', async () => {
    const page = (totalElements: number) => ({ data: [], page: 0, size: 1, totalElements, totalPages: totalElements });
    http.expectOne((request) => request.url === '/api/v1/emails' && request.params.get('status') === 'draft').flush(page(3));
    http.expectOne((request) => request.url === '/api/v1/emails' && request.params.get('status') === 'error').flush(page(1));
    await fixture.whenStable();

    const counts = Array.from(fixture.nativeElement.querySelectorAll('.count') as NodeListOf<HTMLElement>);
    expect(counts.map((count) => count.textContent?.trim())).toEqual(['3', '1']);
  });
});
