import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { testProviders } from '../../testing/test-providers';
import { MailLayout } from './mail-layout';

describe('MailLayout', () => {
  let component: MailLayout;
  let fixture: ComponentFixture<MailLayout>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MailLayout],
      providers: testProviders,
    }).compileComponents();

    fixture = TestBed.createComponent(MailLayout);
    component = fixture.componentInstance;
    // The sidebar asks for its counts; they are not needed in this test.
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).match(() => true);
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
