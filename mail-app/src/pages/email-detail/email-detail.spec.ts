import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { EmailDetailPage } from './email-detail';

describe('EmailDetailPage', () => {
  let component: EmailDetailPage;
  let fixture: ComponentFixture<EmailDetailPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmailDetailPage],
      providers: [provideRouter([{ path: '**', children: [] }])],
    }).compileComponents();

    fixture = TestBed.createComponent(EmailDetailPage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
