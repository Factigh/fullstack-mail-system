import { ComponentFixture, TestBed } from '@angular/core/testing';
import { testProviders } from '../../testing/test-providers';
import { EmailDetailPage } from './email-detail';

describe('EmailDetailPage', () => {
  let component: EmailDetailPage;
  let fixture: ComponentFixture<EmailDetailPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmailDetailPage],
      providers: testProviders,
    }).compileComponents();

    fixture = TestBed.createComponent(EmailDetailPage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
