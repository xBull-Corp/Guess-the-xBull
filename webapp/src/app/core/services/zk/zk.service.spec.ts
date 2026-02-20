import { TestBed } from '@angular/core/testing';

import { ZkService } from './zk.service';

describe('ZkService', () => {
  let service: ZkService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ZkService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
