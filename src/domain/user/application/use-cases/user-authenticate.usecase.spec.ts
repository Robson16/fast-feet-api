import { FakeEncrypter } from "test/cryptography/fake-encrypter";
import { FakeHasher } from "test/cryptography/fake-hasher";
import { userMaker } from "test/factories/user/user-maker";
import { InMemoryUsersRepository } from "test/repositories/in-memory-users-repository";

import { CPF } from "@/domain/user/enterprise/entities/value-objects/cpf";

import { UserAuthenticateUseCase } from "./user-authenticate.usecase";

let inMemoryUsersRepository: InMemoryUsersRepository;
let fakeHasher: FakeHasher;
let fakeEncrypter: FakeEncrypter;
let sut: UserAuthenticateUseCase; // Subject Under Test
const validCpf = CPF.generate().value;

describe("Authenticate User", () => {
  beforeEach(() => {
    inMemoryUsersRepository = new InMemoryUsersRepository();
    fakeHasher = new FakeHasher();
    fakeEncrypter = new FakeEncrypter();
    sut = new UserAuthenticateUseCase(
      inMemoryUsersRepository,
      fakeHasher,
      fakeEncrypter,
    );
  });

  it("should be able to authenticate a user", async () => {
    const user = userMaker({
      cpf: CPF.create(validCpf),
      password: await fakeHasher.hash("123456"),
    });

    inMemoryUsersRepository.items.push(user);

    const result = await sut.execute({
      cpf: validCpf,
      password: "123456",
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({
      accessToken: JSON.stringify({
        sub: user.id.toString(),
        role: user.role.value,
      }),
    });
  });
});
