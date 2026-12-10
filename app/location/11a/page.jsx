import Nav from '../../components/Nav';
import Footer from '../../components/Footer';
import Salon2 from '../../components/Salon2';

export const metadata = { title: 'Salon Fraunhoferstraße 11a | Isar Friseur' };

export default function Salon2Page() {
  return (
    <>
      <Nav/>
      <main style={{ background: 'var(--ghg-ink)' }}>
        <Salon2/>
      </main>
      <Footer/>
    </>
  );
}
