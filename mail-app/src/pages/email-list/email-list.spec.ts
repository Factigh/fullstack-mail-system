import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { EmailListPage } from './email-list';

describe('EmailListPage', () => {
  let component: EmailListPage;
  let fixture: ComponentFixture<EmailListPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmailListPage],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(EmailListPage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
